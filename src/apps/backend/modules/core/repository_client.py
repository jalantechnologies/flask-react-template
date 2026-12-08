import os
import threading
import urllib.parse
from typing import ClassVar, Optional

from pymongo import MongoClient
from pymongo.server_api import ServerApi

from modules.core.base_model import StoredDocument
from modules.core.config.config_service import ConfigService
from modules.core.logger.logger import Logger


class ApplicationRepositoryClient:
    _client: Optional[MongoClient[StoredDocument]] = None
    _owner_pid: Optional[int] = None
    _lock = threading.Lock()

    # TLS on the MongoDB connection is only enforced outside local development and the test suite,
    # where plaintext traffic to a loopback Mongo is expected.
    NON_TLS_EXEMPT_ENVS: ClassVar[frozenset[str]] = frozenset({"development", "testing"})

    @classmethod
    def get_client(cls) -> MongoClient[StoredDocument]:
        connection_caching = ConfigService[bool].get_value(key="mongodb.connection_caching")

        if connection_caching:
            current_pid = os.getpid()

            with cls._lock:
                client = cls._client
                if client is None or cls._owner_pid != current_pid:
                    client = cls._replace_client(current_pid)
                return client

        else:
            return cls._create_client()

    @classmethod
    def _replace_client(cls, current_pid: int) -> MongoClient[StoredDocument]:
        # A client inherited across a fork is abandoned, never closed: its sockets still belong to the parent.
        client = cls._create_client()
        cls._client = client
        cls._owner_pid = current_pid
        return client

    @classmethod
    def _create_client(cls) -> MongoClient[StoredDocument]:
        connection_uri = ConfigService[str].get_value(key="mongodb.uri")
        cls._warn_if_uri_lacks_tls(connection_uri)
        target = cls._describe_target(connection_uri)
        Logger.info(message=f"connecting to database - {target}")
        client: MongoClient[StoredDocument] = MongoClient(connection_uri, server_api=ServerApi("1"))
        Logger.info(message=f"connected to database - {target}")

        return client

    @staticmethod
    def _describe_target(connection_uri: str) -> str:
        parsed = urllib.parse.urlsplit(connection_uri)
        # Without a Mongo scheme the parser can take the username for the scheme.
        if parsed.scheme not in ("mongodb", "mongodb+srv"):
            return "<unreadable>"

        # An "@" past the host part means an unencoded password was split apart, so none of it is safe to log.
        if "@" in f"{parsed.path}{parsed.query}{parsed.fragment}":
            return f"{parsed.scheme}://<unreadable>"

        hosts = parsed.netloc.rpartition("@")[2]
        return f"{parsed.scheme}://{hosts}{parsed.path}"

    @classmethod
    def _warn_if_uri_lacks_tls(cls, connection_uri: str) -> None:
        # Plaintext Mongo traffic exposes credentials and data in transit to anyone on the network
        # segment (SOC 2 CC6.7, ISO 27001 A.10.1). Warn — non-fatal — when the URI does not opt into
        # TLS, since TLS may instead be terminated at the network layer (proxy, service mesh) without
        # appearing in the URI. See docs/mongodb-security.md.
        app_env = os.environ.get("APP_ENV", "development")
        if app_env in cls.NON_TLS_EXEMPT_ENVS:
            return

        parsed = urllib.parse.urlsplit(connection_uri)
        query_params = urllib.parse.parse_qs(parsed.query)

        has_tls = (
            parsed.scheme == "mongodb+srv"
            or query_params.get("tls", [""])[0].lower() == "true"
            or query_params.get("ssl", [""])[0].lower() == "true"
        )

        if not has_tls:
            Logger.warn(
                message=(
                    "MONGODB_URI does not appear to use TLS. In production this exposes data in transit. "
                    "Use mongodb+srv:// (e.g. MongoDB Atlas) or append ?tls=true&tlsCAFile=/path/to/ca.pem "
                    "to a mongodb:// URI. See docs/mongodb-security.md for guidance."
                )
            )
