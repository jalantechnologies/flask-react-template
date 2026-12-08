from modules.core.logger.internal.loggers import Loggers


class LoggerManager:
    @staticmethod
    def mount_logger() -> None:
        Loggers.initialize_loggers()

    @staticmethod
    def stop_propagating_to_root_logger() -> None:
        Loggers.stop_propagating_to_root_logger()
