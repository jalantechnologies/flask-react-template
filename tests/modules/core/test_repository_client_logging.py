import pytest

from modules.core.config.config_service import ConfigService
from modules.core.config.internal.config_manager import ConfigManager
from modules.core.repository_client import ApplicationRepositoryClient

CONSOLE_LOGGER = "modules.core.logger.internal.console_logger"
URI_WITH_CREDENTIALS = (
    "mongodb://app-user:s3cr%40t%2Fword@first.invalid:27017,second.invalid:27018/app-db"
    "?authSource=admin&replicaSet=rs0"
)


@pytest.fixture
def uri_with_credentials(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", URI_WITH_CREDENTIALS)
    monkeypatch.setattr(ConfigService, "config_manager", ConfigManager())
    monkeypatch.setattr(ApplicationRepositoryClient, "_client", None)


class TestGivenAUriWithCredentials:
    class TestWhenTheClientConnects:
        def test_then_the_log_names_the_target_without_them(
            self, uri_with_credentials: None, caplog: pytest.LogCaptureFixture
        ) -> None:
            with caplog.at_level("INFO", logger=CONSOLE_LOGGER):
                ApplicationRepositoryClient.get_client().close()

            logged = "\n".join(record.getMessage() for record in caplog.records)
            assert "connected to database - mongodb://first.invalid:27017,second.invalid:27018/app-db" in logged
            for secret in ("app-user", "s3cr", "word", "authSource", "replicaSet"):
                assert secret not in logged


@pytest.mark.parametrize(
    "connection_uri, expected_target",
    [
        ("mongodb://localhost:27017/app-db", "mongodb://localhost:27017/app-db"),
        (
            "mongodb+srv://app-user:p%40ss%3Aw%2Ford%3F@cluster0.example.net/app-db?retryWrites=true",
            "mongodb+srv://cluster0.example.net/app-db",
        ),
        ("mongodb+srv://app-user:secret@cluster0.example.net", "mongodb+srv://cluster0.example.net"),
        ("mongodb://app-user:sec/ret@localhost:27017/app-db", "mongodb://<unreadable>"),
        ("mongodb://app-user:sec?ret@localhost:27017/app-db", "mongodb://<unreadable>"),
        ("mongodb://app-user:sec#ret@localhost:27017/app-db", "mongodb://<unreadable>"),
        ("app-user:secret@localhost:27017/app-db", "<unreadable>"),
    ],
)
def test_target_description_never_carries_credentials(connection_uri: str, expected_target: str) -> None:
    assert ApplicationRepositoryClient._describe_target(connection_uri) == expected_target
