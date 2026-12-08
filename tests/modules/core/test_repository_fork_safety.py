import os

import pytest

from modules.core.internal.audit.store.audit_log_repository import AuditLogRepository
from modules.core.internal.job_run.store.job_run_repository import JobRunRepository
from modules.core.repository_client import ApplicationRepositoryClient


def _simulate_fork(monkeypatch: pytest.MonkeyPatch) -> None:
    forked_pid = os.getpid() + 1
    monkeypatch.setattr(os, "getpid", lambda: forked_pid)


class TestGivenTheProcessIdChanges:
    class TestWhenTheClientIsRequestedAgain:
        def test_then_a_new_client_is_built_and_reused(self, monkeypatch: pytest.MonkeyPatch) -> None:
            client_before_fork = ApplicationRepositoryClient.get_client()

            _simulate_fork(monkeypatch)
            client_after_fork = ApplicationRepositoryClient.get_client()

            assert client_after_fork is not client_before_fork
            assert ApplicationRepositoryClient.get_client() is client_after_fork

    class TestWhenARepositoryCollectionIsRequestedAgain:
        def test_then_it_belongs_to_the_new_client(self, monkeypatch: pytest.MonkeyPatch) -> None:
            collection_before_fork = JobRunRepository.collection()

            _simulate_fork(monkeypatch)
            collection_after_fork = JobRunRepository.collection()

            assert collection_after_fork.database.client is not collection_before_fork.database.client
            assert collection_after_fork.database.client is ApplicationRepositoryClient.get_client()

    class TestWhenTheAuditCollectionIsRequestedAgain:
        def test_then_it_belongs_to_the_new_client(self, monkeypatch: pytest.MonkeyPatch) -> None:
            collection_before_fork = AuditLogRepository.collection()

            _simulate_fork(monkeypatch)
            collection_after_fork = AuditLogRepository.collection()

            assert collection_after_fork.database.client is not collection_before_fork.database.client
            assert collection_after_fork.database.client is ApplicationRepositoryClient.get_client()


class TestGivenTheProcessIdIsUnchanged:
    class TestWhenCollectionsAreRequestedAgain:
        def test_then_they_are_reused(self) -> None:
            assert JobRunRepository.collection() is JobRunRepository.collection()
            assert AuditLogRepository.collection() is AuditLogRepository.collection()
