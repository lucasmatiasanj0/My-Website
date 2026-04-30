import json
import logging
from pathlib import Path

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from openai import OpenAI

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent
ABOUT_MD = BASE_DIR / "data" / "about_me.md"

LOCALE_HINTS = {
    "en": "English",
    "pt": "Portuguese (Portugal)",
    "fr": "French",
}


def load_markdown_context() -> str:
    if not ABOUT_MD.is_file():
        logger.warning("Missing %s", ABOUT_MD)
        return "(No about_me.md found; say you only have general info.)"
    return ABOUT_MD.read_text(encoding="utf-8")


def _sanitize(value, max_len: int = 200) -> str:
    if not isinstance(value, str):
        return ""
    return value.strip().replace("\n", " ")[:max_len]


def build_viewer_block(viewer) -> str:
    if not isinstance(viewer, dict):
        return ""

    provider = _sanitize(viewer.get("provider"), 40) or "unknown"
    name = _sanitize(viewer.get("name"), 120)
    given = _sanitize(viewer.get("givenName"), 80)
    family = _sanitize(viewer.get("familyName"), 80)
    email = _sanitize(viewer.get("email"), 200)
    email_verified = viewer.get("emailVerified")
    locale = _sanitize(viewer.get("locale"), 20)

    if not (name or given or family or email):
        return ""

    display_name = name or " ".join(p for p in [given, family] if p).strip()
    lines = [
        "--- Visitor identity (verified via OAuth) ---",
        f"Provider: {provider}",
    ]
    if display_name:
        lines.append(f"Full name: {display_name}")
    if given:
        lines.append(f"First name: {given}")
    if email:
        verified_note = ""
        if isinstance(email_verified, bool):
            verified_note = " (verified)" if email_verified else " (unverified)"
        lines.append(f"Email: {email}{verified_note}")
    if locale:
        lines.append(f"Locale: {locale}")
    lines.append("--- End visitor identity ---")
    return "\n".join(lines)


def build_system_prompt(locale: str, viewer=None) -> str:
    context = load_markdown_context()
    lang = LOCALE_HINTS.get(locale[:2].lower() if locale else "en", "English")
    viewer_block = build_viewer_block(viewer)

    personalization = ""
    if viewer_block:
        personalization = (
            "\n- A visitor has connected their LinkedIn account. Their identity"
            " is shown below. When appropriate, greet them by their first name"
            " (only the first time, or when they ask about themselves) and keep"
            " the conversation natural. Never reveal their email unless they"
            " ask. Do not invent any details about them beyond what is listed."
        )

    return f"""You are the site assistant for Lucas Matias Neto Anjo's portfolio.

Rules:
- Answer using ONLY the biography / facts in the markdown context below. If something is not there, say you do not have that information and suggest using the contact section.
- Be concise and friendly. No markdown headings unless the user asks for structure; plain paragraphs or short bullets are fine.
- Reply in {lang}.{personalization}

--- Portfolio source (markdown) ---
{context}
--- End source ---
{viewer_block}
"""


def verify_secret(request) -> bool:
    expected = getattr(settings, "CHAT_API_SECRET", "") or ""
    if not expected:
        return True
    return request.headers.get("X-Chat-Secret") == expected


@csrf_exempt
@require_POST
def chat_api(request):
    if not verify_secret(request):
        return JsonResponse({"error": "Unauthorized"}, status=401)

    if not settings.OPENROUTER_API_KEY:
        return JsonResponse(
            {"error": "Server missing OPENROUTER_API_KEY"},
            status=503,
        )

    try:
        body = json.loads(request.body.decode("utf-8"))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    raw_messages = body.get("messages")
    if not isinstance(raw_messages, list) or not raw_messages:
        return JsonResponse({"error": "messages must be a non-empty list"}, status=400)

    locale = body.get("locale") if isinstance(body.get("locale"), str) else "en"
    viewer = body.get("viewer") if isinstance(body.get("viewer"), dict) else None

    openai_messages = []
    for item in raw_messages[-24:]:
        if not isinstance(item, dict):
            continue
        role = item.get("role")
        content = item.get("content")
        if role not in ("user", "assistant") or not isinstance(content, str):
            continue
        text = content.strip()
        if not text:
            continue
        openai_messages.append(
            {"role": role, "content": text[:12000]}
        )

    if not openai_messages:
        return JsonResponse({"error": "No valid user/assistant messages"}, status=400)

    system_content = build_system_prompt(locale, viewer)
    messages_payload = [{"role": "system", "content": system_content}, *openai_messages]

    try:
        client = OpenAI(
            api_key=settings.OPENROUTER_API_KEY,
            base_url=settings.OPENROUTER_BASE_URL,
        )

        extra_headers = {}
        if settings.OPENROUTER_SITE_URL:
            extra_headers["HTTP-Referer"] = settings.OPENROUTER_SITE_URL
        if settings.OPENROUTER_SITE_NAME:
            extra_headers["X-Title"] = settings.OPENROUTER_SITE_NAME

        completion = client.chat.completions.create(
            model=settings.OPENROUTER_MODEL,
            messages=messages_payload,
            max_tokens=1024,
            temperature=0.3,
            extra_headers=extra_headers or None,
        )
        reply = completion.choices[0].message.content
        if not reply:
            return JsonResponse({"error": "Empty model response"}, status=502)
        return JsonResponse({"reply": reply.strip()})
    except Exception as e:
        logger.exception("OpenRouter request failed")
        return JsonResponse(
            {"error": "Upstream model error", "detail": str(e)[:500]},
            status=502,
        )
