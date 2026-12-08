import json
import logging
from typing import Iterator

import pytest
from scripts.bootstrap_app import BootstrapApp
from web_app import app

from modules.account.internal.store.account_repository import AccountRepository
from modules.core.config.config_service import ConfigService
from modules.core.config.internal.config_manager import ConfigManager
from modules.notification.internal.store.account_notification_preferences_repository import (
    AccountNotificationPreferencesRepository,
)

CONSOLE_LOGGER = "modules.core.logger.internal.console_logger"
ACCESS_TOKEN_URL = "http://127.0.0.1:8080/api/access-tokens"
PREVIEW_CREDENTIALS = {"username": "preview@example.com", "password": "previewpassword"}


def _delete_accounts() -> None:
    AccountRepository.collection().delete_many({})
    AccountNotificationPreferencesRepository.collection().delete_many({})


@pytest.fixture
def preview_config(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    monkeypatch.setenv("MONGODB_URI", ConfigService[str].get_value(key="mongodb.uri"))
    monkeypatch.setenv("ACCOUNTS_TOKEN_SIGNING_KEY", ConfigService[str].get_value(key="accounts.token_signing_key"))
    with monkeypatch.context() as while_loading:
        while_loading.setenv("APP_ENV", "preview")
        preview = ConfigManager()
    monkeypatch.setattr(ConfigService, "config_manager", preview)
    _delete_accounts()

    yield

    _delete_accounts()


class TestGivenThePreviewConfig:
    class TestWhenTheAppBootstraps:
        def test_then_the_test_user_can_log_in(self, preview_config: None) -> None:
            BootstrapApp().run()

            with app.test_client() as client:
                response = client.post(
                    ACCESS_TOKEN_URL, headers={"Content-Type": "application/json"}, data=json.dumps(PREVIEW_CREDENTIALS)
                )

            assert response.status_code == 201

    class TestWhenTheAppBootstrapsAgain:
        def test_then_the_existing_user_is_not_an_error(
            self, preview_config: None, caplog: pytest.LogCaptureFixture
        ) -> None:
            BootstrapApp().run()

            with caplog.at_level("INFO", logger=CONSOLE_LOGGER):
                BootstrapApp().run()

            assert any("already exists" in record.getMessage() for record in caplog.records)
            assert not [record for record in caplog.records if record.levelno >= logging.ERROR]
