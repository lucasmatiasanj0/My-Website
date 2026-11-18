# Deploying the chat backend to Google Cloud Run

This Django app is stateless (no DB writes, no migrations needed) and proxies
requests to OpenRouter. Cloud Run is the right fit: containerized, scales to
zero, free tier covers personal-portfolio traffic, automatic HTTPS.

The frontend lives on **Vercel** and calls this backend through
`app/api/chat/route.ts`, which reads `CHAT_BACKEND_URL` and forwards `POST`
requests to `${CHAT_BACKEND_URL}/api/chat/`.

---

## 0. Before you start: rotate the leaked OpenRouter key

The previous `config/settings.py` contained a hardcoded `OPENROUTER_API_KEY`
fallback. Treat that key as compromised:

1. Go to <https://openrouter.ai/settings/keys>
2. Delete the existing key
3. Create a new one — you'll paste it into Secret Manager below

The settings file no longer contains a fallback; the app now reads the key
from the environment only.

---

## 1. One-time GCP setup

```bash
# Pick or create a project
gcloud auth login
gcloud projects create my-portfolio-XXXXX   # skip if you already have one
gcloud config set project my-portfolio-XXXXX

# Make sure billing is linked (free tier still requires a billing account)
gcloud billing projects link my-portfolio-XXXXX --billing-account=YOUR_BILLING_ID

# Enable the APIs we need
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com
```

Pick a region close to your users. Examples: `europe-west1` (Belgium),
`us-central1` (Iowa), `southamerica-east1` (São Paulo). The rest of this
runbook assumes:

```bash
export REGION=europe-west1
export SERVICE=portfolio-chat
```

---

## 2. Create secrets

Cloud Run can mount Secret Manager values as environment variables.

```bash
# OpenRouter key (use the freshly rotated one)
printf '%s' 'sk-or-v1-PUT-NEW-KEY-HERE' | \
  gcloud secrets create OPENROUTER_API_KEY --data-file=-

# Long random string for Django
python -c "import secrets; print(secrets.token_urlsafe(64))" | tr -d '\n' | \
  gcloud secrets create DJANGO_SECRET_KEY --data-file=-

# Shared secret between Vercel route and this backend (recommended)
python -c "import secrets; print(secrets.token_urlsafe(32))" | tr -d '\n' | \
  gcloud secrets create CHAT_API_SECRET --data-file=-
```

To rotate later: `gcloud secrets versions add OPENROUTER_API_KEY --data-file=-`.

---

## 3. Grant Cloud Run access to the secrets

```bash
PROJECT_NUMBER=$(gcloud projects describe "$(gcloud config get-value project)" --format='value(projectNumber)')
RUNTIME_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

for s in OPENROUTER_API_KEY DJANGO_SECRET_KEY CHAT_API_SECRET; do
  gcloud secrets add-iam-policy-binding "$s" \
    --member="serviceAccount:${RUNTIME_SA}" \
    --role="roles/secretmanager.secretAccessor"
done
```

---

## 4. Deploy

From inside `portfolio-chat-backend/`:

```bash
gcloud run deploy "$SERVICE" \
  --source . \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --concurrency 40 \
  --min-instances 0 \
  --max-instances 3 \
  --timeout 60s \
  --set-env-vars "DJANGO_DEBUG=0,ALLOWED_HOSTS=*,OPENROUTER_MODELS=nvidia/nemotron-3-ultra-550b-a55b:free,google/gemma-4-31b-it:free,OPENROUTER_SITE_NAME=Lucas Portfolio Chat" \
  --set-secrets "OPENROUTER_API_KEY=OPENROUTER_API_KEY:latest,DJANGO_SECRET_KEY=DJANGO_SECRET_KEY:latest,CHAT_API_SECRET=CHAT_API_SECRET:latest"
```

`--source .` triggers Cloud Build to build the Docker image, push it to
Artifact Registry, and deploy. The first build is slow (~3–5 min); subsequent
deploys are faster thanks to layer caching.

When it finishes, gcloud prints a `https://portfolio-chat-XXXXXX-ew.a.run.app`
URL — note it down.

### Why `ALLOWED_HOSTS=*`?

Cloud Run gives the service multiple hostnames (the `run.app` URL plus any
custom domain you map). `*` is fine here because the backend only exposes a
single public POST endpoint and additionally checks `X-Chat-Secret`. If you
prefer to be strict, replace `*` with a comma-separated list of the exact
hostnames.

---

## 5. Smoke-test the deployment

```bash
URL="https://portfolio-chat-XXXXXX-ew.a.run.app"
SECRET="$(gcloud secrets versions access latest --secret=CHAT_API_SECRET)"

curl -i -X POST "$URL/api/chat/" \
  -H "Content-Type: application/json" \
  -H "X-Chat-Secret: $SECRET" \
  -d '{"locale":"en","messages":[{"role":"user","content":"Say hi in one short sentence."}]}'
```

You should get back `{"reply":"..."}`. If you get `Unauthorized`, the
`X-Chat-Secret` header is missing or wrong. If you get `503`, the OpenRouter
key isn't being read — double-check the `--set-secrets` flag.

Tail logs while testing:

```bash
gcloud run services logs tail "$SERVICE" --region "$REGION"
```

---

## 6. Wire it to the Vercel frontend

In the Vercel dashboard for the `minimalist-portfolio-website` project, add
two **server-side** environment variables (do NOT prefix with `NEXT_PUBLIC_`):

| Name | Value |
|---|---|
| `CHAT_BACKEND_URL` | `https://portfolio-chat-XXXXXX-ew.a.run.app` (no trailing slash) |
| `CHAT_API_SECRET` | the same value you stored in Secret Manager |

Apply them to **Production** (and Preview if you want PR deploys to work).
Then redeploy / trigger a new build on Vercel — Next.js doesn't pick up env
var changes automatically.

`app/api/chat/route.ts` already reads both vars and forwards the request, so
no code change is required.

---

## 7. Lock down CORS (optional but recommended)

Once you know your production domain (e.g. `https://lucasanjo.com`), tighten
CORS so random sites can't call the backend directly:

```bash
gcloud run services update "$SERVICE" \
  --region "$REGION" \
  --update-env-vars "CORS_ALLOWED_ORIGINS=https://lucasanjo.com,https://www.lucasanjo.com"
```

The Vercel-side `app/api/chat/route.ts` calls the backend server-to-server
(no browser CORS involved), so this only affects direct browser calls — which
you generally don't want anyway.

---

## 8. Updating after code changes

```bash
cd portfolio-chat-backend
gcloud run deploy "$SERVICE" --source . --region "$REGION"
```

Env vars and secrets persist across deploys; you only need to re-pass them if
you want to change values.

---

## 9. Troubleshooting

| Symptom | Likely cause |
|---|---|
| `502 Upstream model error` | OpenRouter key invalid / model name wrong / rate-limited |
| `503 Server missing OPENROUTER_API_KEY` | Secret not mounted; check `--set-secrets` flag |
| `401 Unauthorized` | Vercel `CHAT_API_SECRET` doesn't match the backend secret |
| `400 DisallowedHost` in logs | Add the Cloud Run hostname to `ALLOWED_HOSTS` |
| Cold-start latency on first request | Expected with `--min-instances 0`. Set `--min-instances 1` if you want to keep one warm (~\$5–10/mo) |

Useful commands:

```bash
gcloud run services describe "$SERVICE" --region "$REGION"
gcloud run revisions list --service "$SERVICE" --region "$REGION"
gcloud run services logs read "$SERVICE" --region "$REGION" --limit 100
```

---

## 10. Cost expectation

Cloud Run free tier per month:

- 2,000,000 requests
- 360,000 GB-seconds of memory
- 180,000 vCPU-seconds

With `--min-instances 0` and personal-portfolio traffic, expected bill is
**\$0/month**. Secret Manager: 6 free active secret versions, then \$0.06 per
version-month. Artifact Registry: a few cents/month for the image.
