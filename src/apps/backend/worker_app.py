from dotenv import load_dotenv

load_dotenv()

from celery.signals import after_setup_logger, beat_init, worker_ready

from modules.core.celery_app import app
from modules.core.job_registry import JobRegistry
from modules.core.logger.logger_manager import LoggerManager

LoggerManager.mount_logger()

# Register at import, before the worker snapshots app.tasks into its consumption strategies; a task
# registered only after that snapshot is rejected as unregistered even while present in app.tasks.
JobRegistry.initialize()


@after_setup_logger.connect
def keep_app_logs_off_the_celery_root_logger(**kwargs: object) -> None:
    # Celery adds its own handler to the root logger, which would print every app log line a second time.
    LoggerManager.stop_propagating_to_root_logger()


@worker_ready.connect
def reregister_jobs_on_worker_ready(sender: object = None, **kwargs: object) -> None:
    JobRegistry.initialize()


@beat_init.connect
def reregister_jobs_on_beat_init(sender: object = None, **kwargs: object) -> None:
    JobRegistry.initialize()


__all__ = ["app"]
