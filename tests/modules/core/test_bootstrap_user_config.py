import os
from unittest.mock import patch

from modules.core.config.internal.config_manager import ConfigManager
from tests.modules.core.base_test_config import BaseTestConfig


class TestBootstrapUserConfig(BaseTestConfig):
    def test_preview_resolves_its_test_user(self) -> None:
        self._assert_test_user(
            "preview", first_name="Preview", username="preview@example.com", password="previewpassword"
        )

    def test_development_resolves_its_test_user(self) -> None:
        self._assert_test_user("development", first_name="Dev", username="dev@example.com", password="devpassword")

    def test_development_resolves_its_signing_key(self) -> None:
        config = self._load_config("development")

        assert config.get("accounts.token_signing_key") == "insecure-local-development-signing-key"

    def _assert_test_user(self, app_env: str, *, first_name: str, username: str, password: str) -> None:
        config = self._load_config(app_env)

        assert config.get("accounts.create_test_user_account") is True
        assert config.get("accounts.test_user.first_name") == first_name
        assert config.get("accounts.test_user.last_name") == "User"
        assert config.get("accounts.test_user.username") == username
        assert config.get("accounts.test_user.password") == password

    @staticmethod
    def _load_config(app_env: str) -> ConfigManager:
        with patch.dict(os.environ, {"APP_ENV": app_env}):
            return ConfigManager()
