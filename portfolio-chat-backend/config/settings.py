import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"

_DEV_SECRET_KEY = "dev-only-change-me-in-production-not-secret"
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", _DEV_SECRET_KEY)
if not DEBUG and SECRET_KEY == _DEV_SECRET_KEY:
    raise RuntimeError(
        "DJANGO_SECRET_KEY must be set when DJANGO_DEBUG=0."
    )

ALLOWED_HOSTS = [
    h.strip()
    for h in os.environ.get("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
    if h.strip()
]

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "chat",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
]

ROOT_URLCONF = "config.urls"

WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

_cors = os.environ.get("CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
CORS_ALLOWED_ORIGINS = [o.strip() for o in _cors.split(",") if o.strip()]
CORS_ALLOW_HEADERS = [
    "accept",
    "accept-encoding",
    "authorization",
    "content-type",
    "origin",
    "x-chat-secret",
]

CHAT_API_SECRET = os.environ.get("CHAT_API_SECRET", "").strip()
# Without a secret anyone who finds the URL could spend the OpenRouter quota,
# so production refuses to start without one. Local dev (DEBUG=1) may skip it.
if not DEBUG and not CHAT_API_SECRET:
    raise RuntimeError("CHAT_API_SECRET must be set when DJANGO_DEBUG=0.")

# Per-visitor limit: this many chat requests per window (seconds).
CHAT_RATE_LIMIT = int(os.environ.get("CHAT_RATE_LIMIT", "20"))
CHAT_RATE_WINDOW = int(os.environ.get("CHAT_RATE_WINDOW", "60"))

# --- OpenRouter (OpenAI-compatible API) -------------------------------------
# Get a key at https://openrouter.ai/settings/keys
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "").strip()
# Models are tried in order until one answers, so a single free model being
# rate-limited or retired does not take the chat down. Comma-separated.
_DEFAULT_MODELS = (
    "nvidia/nemotron-3-ultra-550b-a55b:free,"
    "google/gemma-4-31b-it:free,"
    "google/gemma-4-26b-a4b-it:free"
)
OPENROUTER_MODELS = [
    m.strip()
    for m in os.environ.get(
        "OPENROUTER_MODELS", os.environ.get("OPENROUTER_MODEL", _DEFAULT_MODELS)
    ).split(",")
    if m.strip()
]
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
OPENROUTER_SITE_URL = os.environ.get("OPENROUTER_SITE_URL", "").strip()
OPENROUTER_SITE_NAME = os.environ.get("OPENROUTER_SITE_NAME", "").strip()

# --- Production hardening ----------------------------------------------------
# Cloud Run terminates TLS at the edge and forwards requests over HTTP with the
# X-Forwarded-Proto header. Trust it so request.is_secure() returns True.
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    USE_X_FORWARDED_HOST = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

# Send logs to stdout so Cloud Run / Cloud Logging picks them up.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "simple": {
            "format": "[{levelname}] {name}: {message}",
            "style": "{",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "simple",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": os.environ.get("LOG_LEVEL", "INFO"),
    },
    "loggers": {
        "django": {
            "handlers": ["console"],
            "level": os.environ.get("DJANGO_LOG_LEVEL", "INFO"),
            "propagate": False,
        },
    },
}
