import importlib
import logging
from typing import Iterator

import pytest
import worker_app
from celery.signals import after_setup_logger

from modules.core.logger.internal.console_logger import ConsoleLogger
from modules.core.logger.internal.loggers import Loggers


@pytest.fixture(autouse=True)
def restore_process_global_logger_state() -> Iterator[None]:
    registered_loggers = list(Loggers._LOGGERS)
    console_logger = logging.getLogger(ConsoleLogger.__module__)
    propagate = console_logger.propagate

    yield

    console_logger.propagate = propagate
    Loggers._LOGGERS[:] = registered_loggers


class TestGivenNoLoggerIsMounted:
    class TestWhenTheWorkerEntrypointLoads:
        def test_then_the_app_logger_is_mounted(self) -> None:
            Loggers._LOGGERS.clear()

            importlib.reload(worker_app)

            assert [type(logger) for logger in Loggers._LOGGERS] == [ConsoleLogger]


class TestGivenCeleryHasConfiguredItsRootLogger:
    class TestWhenTheSetupSignalFires:
        def test_then_app_logs_no_longer_reach_the_root_logger(self) -> None:
            importlib.reload(worker_app)

            after_setup_logger.send(
                sender=None, logger=logging.getLogger(), loglevel=logging.INFO, logfile=None, format="", colorize=False
            )

            assert logging.getLogger(ConsoleLogger.__module__).propagate is False
