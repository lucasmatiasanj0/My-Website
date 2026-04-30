"""Gunicorn config tuned for Cloud Run.

Used only if you invoke gunicorn with `-c gunicorn.conf.py`. The Dockerfile
passes flags directly so this file is documentation / local reference, but
keeping it here lets you `gunicorn -c gunicorn.conf.py config.wsgi` locally
to mirror the production setup.
"""

import os

bind = f"0.0.0.0:{os.environ.get('PORT', '8080')}"

# Cloud Run gives 1 vCPU per instance by default. The chat view is I/O bound
# (waiting on OpenRouter), so threads scale better than processes.
workers = int(os.environ.get("GUNICORN_WORKERS", "1"))
threads = int(os.environ.get("GUNICORN_THREADS", "8"))
worker_class = "gthread"

# Cloud Run enforces request timeouts at the platform layer (default 5min).
# Disabling gunicorn's own timeout avoids it killing slow LLM calls early.
timeout = 0
graceful_timeout = 30
keepalive = 5

accesslog = "-"
errorlog = "-"
loglevel = os.environ.get("GUNICORN_LOG_LEVEL", "info")
