import multiprocessing
import os
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from gunicorn.arbiter import Arbiter
    from gunicorn.workers.base import Worker

# Server Socket
bind = "0.0.0.0:8080"

# Worker Processes
workers = multiprocessing.cpu_count() * 2 + 1
worker_class = "gthread"
threads = 2 * multiprocessing.cpu_count()

# Preload app before forking workers
# This ensures bootstrap tasks run once in the master process
preload_app = True

reload = os.environ.get("APP_ENV", "development") == "development"

# Logging
loglevel = "info"
accesslog = "-"
access_log_format = "app - request - %(h)s - %(s)s - %(m)s - %(M)sms - %(U)s - %({user-agent}i)s"
errorlog = "-"


def post_fork(_server: "Arbiter", _worker: "Worker") -> None:
    import logging

    from modules.core.logger.internal.json_formatter import JsonFormatter

    formatter = JsonFormatter()
    for name in ("gunicorn.access", "gunicorn.error"):
        for handler in logging.getLogger(name).handlers:
            handler.setFormatter(formatter)


# Timeout
timeout = 30
keepalive = 2
