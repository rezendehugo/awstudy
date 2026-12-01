from __future__ import annotations

import tempfile
import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path

from clab_translation.database import TranslationDatabase
from clab_translation.models import JobInput, SegmentInput


class RecoveryTests(unittest.TestCase):
    def test_job_does_not_become_terminal_while_other_segments_are_active(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            job_id, _ = database.create_job(JobInput(
                "mixed", "en", "pt-BR", (SegmentInput("one", "One"), SegmentInput("two", "Two"))
            ), 10)
            first = database.claim("worker", ("queued",), "translating", 1, 30)[0]
            database.update_segment(first["row_id"], "worker", "needs_human", draft_text="Um")
            self.assertEqual(database.get_job(job_id)["status"], "queued")

    def test_retry_keeps_successful_draft_instead_of_retranslating(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            job_id, _ = database.create_job(
                JobInput("retry", "en", "pt-BR", (SegmentInput("one", "Source"),)), 10
            )
            claimed = database.claim("worker", ("queued",), "translating", 1, 30)[0]
            database.update_segment(claimed["row_id"], "worker", "needs_human", draft_text="Rascunho")
            self.assertEqual(database.retry_job(job_id), 1)
            self.assertEqual(database.list_segments(job_id)[0]["status"], "translated")

    def test_expired_worker_lease_is_reclaimed(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            job_id, _ = database.create_job(
                JobInput("bank", "en", "pt-BR", (SegmentInput("q1", "Question"),)), 10
            )
            claimed = database.claim("worker-one", ("queued",), "translating", 1, 120)
            self.assertEqual(len(claimed), 1)
            with database.connect() as connection:
                connection.execute(
                    "UPDATE segments SET lease_until=? WHERE job_id=?",
                    ((datetime.now(UTC) - timedelta(seconds=1)).isoformat(), job_id),
                )
            reclaimed = database.claim("worker-two", ("translating",), "translating", 1, 120)
            self.assertEqual(len(reclaimed), 1)
            self.assertEqual(reclaimed[0]["lease_owner"], "worker-two")

    def test_lost_lease_prevents_stale_commit(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            database.create_job(JobInput("bank", "en", "pt-BR", (SegmentInput("q1", "Question"),)), 10)
            row = database.claim("worker-one", ("queued",), "translating", 1, 120)[0]
            with database.connect() as connection:
                connection.execute("UPDATE segments SET lease_owner='worker-two' WHERE row_id=?", (row["row_id"],))
            with self.assertRaisesRegex(RuntimeError, "lease was lost"):
                database.update_segment(row["row_id"], "worker-one", "translated", draft_text="Pergunta")

    def test_successful_stage_resets_failure_attempt_budget(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            database.create_job(JobInput("bank", "en", "pt-BR", (SegmentInput("q1", "Question"),)), 10)
            row = database.claim("worker-one", ("queued",), "translating", 1, 120)[0]
            database.update_segment(row["row_id"], "worker-one", "translated", draft_text="Pergunta")
            stored = database.list_segments(row["job_id"])[0]
            self.assertEqual(stored["attempts"], 0)


if __name__ == "__main__":
    unittest.main()
