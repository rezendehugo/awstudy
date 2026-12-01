from __future__ import annotations

import hashlib
import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any, Iterator

from .models import JobInput, JobStatus, LicenseTrack, SegmentInput


SCHEMA_VERSION = 2


def _now() -> str:
    return datetime.now(UTC).isoformat()


def source_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def job_idempotency_key(job: JobInput) -> str:
    value = {
        "sourceId": job.source_id,
        "sourceLanguage": job.source_language,
        "targetLanguage": job.target_language,
        "licenseTrack": job.license_track.value,
        "glossaryRevision": job.glossary_revision,
        "translatorRevision": job.translator_revision,
        "reviewerRevision": job.reviewer_revision,
        "promptRevision": job.prompt_revision,
        "translatorProvider": job.translator_provider,
        "reviewerProvider": job.reviewer_provider,
        "translatorModel": job.translator_model,
        "reviewerModel": job.reviewer_model,
        "reviewPolicy": job.review_policy,
        "segments": [
            {"id": segment.id, "text": segment.text, "kind": segment.kind, "groupId": segment.group_id}
            for segment in job.segments
        ],
    }
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


class TranslationDatabase:
    def __init__(self, path: Path):
        self.path = path

    def connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.path, timeout=10, isolation_level=None)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("PRAGMA busy_timeout = 10000")
        return connection

    def initialize(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as connection:
            connection.execute("PRAGMA journal_mode = WAL")
            connection.executescript("""
                CREATE TABLE IF NOT EXISTS schema_meta (
                    version INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS jobs (
                    id TEXT PRIMARY KEY,
                    idempotency_key TEXT NOT NULL UNIQUE,
                    source_id TEXT NOT NULL,
                    source_language TEXT NOT NULL,
                    target_language TEXT NOT NULL,
                    license_track TEXT NOT NULL CHECK (license_track IN ('publishable', 'research-only')),
                    status TEXT NOT NULL,
                    glossary_revision TEXT NOT NULL,
                    translator_revision TEXT NOT NULL,
                    reviewer_revision TEXT NOT NULL,
                    prompt_revision TEXT NOT NULL,
                    translator_provider TEXT NOT NULL DEFAULT 'unknown',
                    reviewer_provider TEXT NOT NULL DEFAULT 'none',
                    translator_model TEXT NOT NULL DEFAULT 'unknown',
                    reviewer_model TEXT NOT NULL DEFAULT 'none',
                    review_policy TEXT NOT NULL DEFAULT 'flagged',
                    cancel_requested INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS segments (
                    row_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
                    external_id TEXT NOT NULL,
                    group_id TEXT,
                    position INTEGER NOT NULL,
                    kind TEXT NOT NULL,
                    source_text TEXT NOT NULL,
                    source_hash TEXT NOT NULL,
                    status TEXT NOT NULL,
                    protected_text TEXT,
                    protected_values_json TEXT,
                    draft_text TEXT,
                    final_text TEXT,
                    confidence REAL,
                    qa_json TEXT,
                    review_json TEXT,
                    translation_metadata_json TEXT,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    lease_owner TEXT,
                    lease_until TEXT,
                    next_attempt_at TEXT,
                    error_code TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    UNIQUE(job_id, external_id)
                );
                CREATE INDEX IF NOT EXISTS segments_claim_idx
                    ON segments(status, next_attempt_at, lease_until, position);
                CREATE TABLE IF NOT EXISTS events (
                    sequence INTEGER PRIMARY KEY AUTOINCREMENT,
                    job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
                    segment_row_id INTEGER REFERENCES segments(row_id) ON DELETE CASCADE,
                    event_type TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS snapshots (
                    job_id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
                    checksum TEXT NOT NULL,
                    result_json TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """)
            count = connection.execute("SELECT COUNT(*) FROM schema_meta").fetchone()[0]
            if count == 0:
                connection.execute("INSERT INTO schema_meta(version) VALUES (?)", (SCHEMA_VERSION,))
            else:
                version = int(connection.execute("SELECT version FROM schema_meta").fetchone()[0])
                if version == 1:
                    for statement in (
                        "ALTER TABLE jobs ADD COLUMN translator_provider TEXT NOT NULL DEFAULT 'unknown'",
                        "ALTER TABLE jobs ADD COLUMN reviewer_provider TEXT NOT NULL DEFAULT 'none'",
                        "ALTER TABLE jobs ADD COLUMN translator_model TEXT NOT NULL DEFAULT 'unknown'",
                        "ALTER TABLE jobs ADD COLUMN reviewer_model TEXT NOT NULL DEFAULT 'none'",
                        "ALTER TABLE jobs ADD COLUMN review_policy TEXT NOT NULL DEFAULT 'flagged'",
                        "ALTER TABLE segments ADD COLUMN translation_metadata_json TEXT",
                    ):
                        connection.execute(statement)
                    connection.execute("UPDATE schema_meta SET version=?", (SCHEMA_VERSION,))
                elif version != SCHEMA_VERSION:
                    raise RuntimeError("unsupported translation database schema")

    @contextmanager
    def transaction(self) -> Iterator[sqlite3.Connection]:
        connection = self.connect()
        try:
            connection.execute("BEGIN IMMEDIATE")
            yield connection
            connection.execute("COMMIT")
        except Exception:
            connection.execute("ROLLBACK")
            raise
        finally:
            connection.close()

    @staticmethod
    def _event(
        connection: sqlite3.Connection,
        job_id: str,
        event_type: str,
        payload: dict[str, Any],
        segment_row_id: int | None = None,
    ) -> None:
        connection.execute(
            "INSERT INTO events(job_id, segment_row_id, event_type, payload_json, created_at) VALUES (?, ?, ?, ?, ?)",
            (job_id, segment_row_id, event_type, json.dumps(payload, ensure_ascii=False, sort_keys=True), _now()),
        )

    def queued_count(self) -> int:
        with self.connect() as connection:
            return int(connection.execute(
                "SELECT COUNT(*) FROM segments WHERE status IN ('queued','retry_wait','translating','checking','revising')"
            ).fetchone()[0])

    def create_job(self, job: JobInput, max_queued_segments: int) -> tuple[str, bool]:
        key = job_idempotency_key(job)
        with self.transaction() as connection:
            existing = connection.execute("SELECT id FROM jobs WHERE idempotency_key = ?", (key,)).fetchone()
            if existing:
                return str(existing["id"]), False
            queued = int(connection.execute(
                "SELECT COUNT(*) FROM segments WHERE status IN ('queued','retry_wait','translating','checking','revising')"
            ).fetchone()[0])
            if queued + len(job.segments) > max_queued_segments:
                raise OverflowError("translation queue capacity exceeded")
            job_id = str(uuid.uuid4())
            now = _now()
            connection.execute(
                """INSERT INTO jobs(
                    id,idempotency_key,source_id,source_language,target_language,license_track,status,
                    glossary_revision,translator_revision,reviewer_revision,prompt_revision,
                    translator_provider,reviewer_provider,translator_model,reviewer_model,review_policy,
                    created_at,updated_at
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    job_id, key, job.source_id, job.source_language, job.target_language,
                    job.license_track.value, JobStatus.QUEUED.value, job.glossary_revision,
                    job.translator_revision, job.reviewer_revision, job.prompt_revision,
                    job.translator_provider, job.reviewer_provider, job.translator_model,
                    job.reviewer_model, job.review_policy, now, now,
                ),
            )
            for position, segment in enumerate(job.segments):
                connection.execute(
                    """INSERT INTO segments(
                        job_id,external_id,group_id,position,kind,source_text,source_hash,status,created_at,updated_at
                    ) VALUES (?,?,?,?,?,?,?,?,?,?)""",
                    (
                        job_id, segment.id, segment.group_id, position, segment.kind, segment.text,
                        source_hash(segment.text), JobStatus.QUEUED.value, now, now,
                    ),
                )
            self._event(connection, job_id, "job.created", {"segments": len(job.segments), "idempotencyKey": key})
            return job_id, True

    def get_job(self, job_id: str) -> dict[str, Any] | None:
        with self.connect() as connection:
            job = connection.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
            if not job:
                return None
            counts = connection.execute(
                "SELECT status, COUNT(*) count FROM segments WHERE job_id = ? GROUP BY status", (job_id,)
            ).fetchall()
            return {**dict(job), "counts": {row["status"]: row["count"] for row in counts}}

    def list_segments(self, job_id: str) -> list[dict[str, Any]]:
        with self.connect() as connection:
            rows = connection.execute(
                "SELECT * FROM segments WHERE job_id = ? ORDER BY position", (job_id,)
            ).fetchall()
            return [dict(row) for row in rows]

    def claim(self, worker_id: str, statuses: tuple[str, ...], next_status: str, limit: int, lease_seconds: int) -> list[dict[str, Any]]:
        now = datetime.now(UTC)
        now_text = now.isoformat()
        lease_until = (now + timedelta(seconds=lease_seconds)).isoformat()
        placeholders = ",".join("?" for _ in statuses)
        with self.transaction() as connection:
            rows = connection.execute(
                f"""SELECT s.* FROM segments s JOIN jobs j ON j.id=s.job_id
                    WHERE s.status IN ({placeholders}) AND j.cancel_requested=0
                      AND (s.next_attempt_at IS NULL OR s.next_attempt_at <= ?)
                      AND (s.lease_until IS NULL OR s.lease_until < ?)
                    ORDER BY s.position LIMIT ?""",
                (*statuses, now_text, now_text, limit),
            ).fetchall()
            claimed: list[dict[str, Any]] = []
            for row in rows:
                changed = connection.execute(
                    """UPDATE segments SET status=?,lease_owner=?,lease_until=?,attempts=attempts+1,updated_at=?
                       WHERE row_id=? AND (lease_until IS NULL OR lease_until < ?)""",
                    (next_status, worker_id, lease_until, now_text, row["row_id"], now_text),
                ).rowcount
                if changed:
                    self._event(connection, row["job_id"], f"segment.{next_status}", {"worker": worker_id}, row["row_id"])
                    claimed.append({**dict(row), "status": next_status, "lease_owner": worker_id, "lease_until": lease_until})
            self._refresh_jobs(connection)
            return claimed

    def update_segment(self, row_id: int, worker_id: str, status: str, **fields: Any) -> None:
        allowed = {
            "protected_text", "protected_values_json", "draft_text", "final_text", "confidence",
            "qa_json", "review_json",
            "translation_metadata_json",
        }
        unknown = set(fields) - allowed
        if unknown:
            raise ValueError(f"unsupported segment fields: {sorted(unknown)}")
        assignments = [
            "status=?", "lease_owner=NULL", "lease_until=NULL", "attempts=0",
            "next_attempt_at=NULL", "error_code=NULL", "updated_at=?",
        ]
        values: list[Any] = [status, _now()]
        for name, value in fields.items():
            assignments.append(f"{name}=?")
            values.append(value)
        values.extend((row_id, worker_id))
        with self.transaction() as connection:
            row = connection.execute("SELECT job_id FROM segments WHERE row_id=?", (row_id,)).fetchone()
            if not row:
                raise KeyError("segment not found")
            changed = connection.execute(
                f"UPDATE segments SET {','.join(assignments)} WHERE row_id=? AND lease_owner=?",
                values,
            ).rowcount
            if changed != 1:
                raise RuntimeError("segment lease was lost")
            self._event(connection, row["job_id"], f"segment.{status}", {"fields": sorted(fields)}, row_id)
            self._refresh_jobs(connection)

    def fail_segment(self, row_id: int, worker_id: str, error_code: str, max_attempts: int) -> None:
        with self.transaction() as connection:
            row = connection.execute("SELECT job_id,attempts FROM segments WHERE row_id=?", (row_id,)).fetchone()
            if not row:
                raise KeyError("segment not found")
            terminal = int(row["attempts"]) >= max_attempts
            status = JobStatus.DEAD_LETTER.value if terminal else JobStatus.RETRY_WAIT.value
            delay = min(300, 2 ** int(row["attempts"]))
            next_attempt = None if terminal else (datetime.now(UTC) + timedelta(seconds=delay)).isoformat()
            changed = connection.execute(
                """UPDATE segments SET status=?,lease_owner=NULL,lease_until=NULL,next_attempt_at=?,error_code=?,updated_at=?
                   WHERE row_id=? AND lease_owner=?""",
                (status, next_attempt, error_code[:120], _now(), row_id, worker_id),
            ).rowcount
            if changed != 1:
                raise RuntimeError("segment lease was lost")
            self._event(connection, row["job_id"], f"segment.{status}", {"errorCode": error_code[:120]}, row_id)
            self._refresh_jobs(connection)

    def request_cancel(self, job_id: str) -> bool:
        with self.transaction() as connection:
            changed = connection.execute(
                "UPDATE jobs SET cancel_requested=1,updated_at=? WHERE id=? AND status NOT IN ('completed','cancelled')",
                (_now(), job_id),
            ).rowcount
            if changed:
                connection.execute(
                    "UPDATE segments SET status='cancelled',updated_at=? WHERE job_id=? AND status IN ('queued','retry_wait')",
                    (_now(), job_id),
                )
                self._event(connection, job_id, "job.cancel_requested", {})
                self._refresh_jobs(connection)
            return bool(changed)

    def retry_job(self, job_id: str) -> int:
        with self.transaction() as connection:
            changed = connection.execute(
                """UPDATE segments SET status=CASE WHEN draft_text IS NULL THEN 'queued' ELSE 'translated' END,
                   attempts=0,next_attempt_at=NULL,error_code=NULL,updated_at=?
                   WHERE job_id=? AND status IN ('dead_letter','needs_human')""",
                (_now(), job_id),
            ).rowcount
            if changed:
                connection.execute("UPDATE jobs SET cancel_requested=0,updated_at=? WHERE id=?", (_now(), job_id))
                self._event(connection, job_id, "job.retried", {"segments": changed})
                self._refresh_jobs(connection)
            return changed

    def fork_for_review(self, job_id: str, prompt_revision: str) -> tuple[str, bool, int, int]:
        """Create a provenance-safe review revision while reusing completed results."""
        if not prompt_revision.strip():
            raise ValueError("prompt revision must not be empty")
        with self.connect() as connection:
            source_job = connection.execute("SELECT * FROM jobs WHERE id=?", (job_id,)).fetchone()
            if not source_job:
                raise KeyError("job not found")
            source_segments = connection.execute(
                "SELECT * FROM segments WHERE job_id=? ORDER BY position", (job_id,)
            ).fetchall()
        if not source_segments:
            raise RuntimeError("source job has no segments")
        unsupported = [row["external_id"] for row in source_segments
                       if row["status"] not in {JobStatus.COMPLETED.value, JobStatus.NEEDS_HUMAN.value}]
        if unsupported:
            raise RuntimeError("source job must contain only completed or needs_human segments")
        missing_drafts = [row["external_id"] for row in source_segments
                          if row["status"] == JobStatus.NEEDS_HUMAN.value and not row["draft_text"]]
        if missing_drafts:
            raise RuntimeError("held segments without drafts cannot use review-only revision")

        request = JobInput(
            source_id=source_job["source_id"],
            source_language=source_job["source_language"],
            target_language=source_job["target_language"],
            segments=tuple(SegmentInput(row["external_id"], row["source_text"], row["kind"], row["group_id"])
                           for row in source_segments),
            license_track=LicenseTrack(source_job["license_track"]),
            glossary_revision=source_job["glossary_revision"],
            translator_revision=source_job["translator_revision"],
            reviewer_revision=source_job["reviewer_revision"],
            prompt_revision=prompt_revision,
            translator_provider=source_job["translator_provider"],
            reviewer_provider=source_job["reviewer_provider"],
            translator_model=source_job["translator_model"],
            reviewer_model=source_job["reviewer_model"],
            review_policy=source_job["review_policy"],
        )
        revised_job_id, created = self.create_job(request, max_queued_segments=max(20_000, len(source_segments)))
        if not created:
            with self.connect() as connection:
                counts = dict(connection.execute(
                    "SELECT status,COUNT(*) FROM segments WHERE job_id=? GROUP BY status", (revised_job_id,)
                ).fetchall())
            return revised_job_id, False, int(counts.get(JobStatus.COMPLETED.value, 0)), int(
                counts.get(JobStatus.TRANSLATED.value, 0)
            )

        completed = 0
        queued_review = 0
        now = _now()
        with self.transaction() as connection:
            for row in source_segments:
                if row["status"] == JobStatus.COMPLETED.value:
                    status = JobStatus.COMPLETED.value
                    final_text = row["final_text"]
                    review_json = row["review_json"]
                    completed += 1
                else:
                    status = JobStatus.TRANSLATED.value
                    final_text = None
                    review_json = None
                    queued_review += 1
                connection.execute(
                    """UPDATE segments SET status=?,protected_text=?,protected_values_json=?,draft_text=?,
                       final_text=?,confidence=?,qa_json=?,review_json=?,translation_metadata_json=?,
                       attempts=0,lease_owner=NULL,lease_until=NULL,next_attempt_at=NULL,error_code=NULL,updated_at=?
                       WHERE job_id=? AND external_id=?""",
                    (status, row["protected_text"], row["protected_values_json"], row["draft_text"],
                     final_text, row["confidence"], row["qa_json"], review_json,
                     row["translation_metadata_json"], now, revised_job_id, row["external_id"]),
                )
            self._event(connection, revised_job_id, "job.review_revision_created", {
                "sourceJobId": job_id,
                "promptRevision": prompt_revision,
                "reusedCompletedSegments": completed,
                "queuedReviewSegments": queued_review,
            })
            self._refresh_jobs(connection)
        return revised_job_id, True, completed, queued_review

    def apply_review_resolutions(
        self, job_id: str, resolutions: dict[str, tuple[str, dict[str, Any]]]
    ) -> int:
        """Apply already-validated machine-assisted resolutions to every held segment."""
        with self.transaction() as connection:
            job = connection.execute("SELECT id FROM jobs WHERE id=?", (job_id,)).fetchone()
            if not job:
                raise KeyError("job not found")
            held = connection.execute(
                "SELECT external_id FROM segments WHERE job_id=? AND status='needs_human'", (job_id,)
            ).fetchall()
            held_ids = {str(row["external_id"]) for row in held}
            supplied_ids = set(resolutions)
            if supplied_ids != held_ids:
                missing = sorted(held_ids - supplied_ids)
                unexpected = sorted(supplied_ids - held_ids)
                raise ValueError(f"resolution set must exactly match held segments; missing={missing}, unexpected={unexpected}")
            now = _now()
            for external_id, (text, review) in resolutions.items():
                connection.execute(
                    """UPDATE segments SET status='completed',final_text=?,review_json=?,
                       lease_owner=NULL,lease_until=NULL,next_attempt_at=NULL,error_code=NULL,updated_at=?
                       WHERE job_id=? AND external_id=? AND status='needs_human'""",
                    (text, json.dumps(review, ensure_ascii=False, sort_keys=True), now, job_id, external_id),
                )
            self._event(connection, job_id, "job.review_resolutions_applied", {
                "segments": len(resolutions),
                "reviewType": "codex-assisted-machine-review",
            })
            self._refresh_jobs(connection)
        return len(resolutions)

    def build_snapshot(self, job_id: str) -> dict[str, Any]:
        with self.transaction() as connection:
            existing = connection.execute(
                "SELECT result_json FROM snapshots WHERE job_id=?", (job_id,)
            ).fetchone()
            if existing:
                return json.loads(existing["result_json"])
            job = connection.execute("SELECT * FROM jobs WHERE id=?", (job_id,)).fetchone()
            if not job:
                raise KeyError("job not found")
            segments = connection.execute(
                "SELECT * FROM segments WHERE job_id=? ORDER BY position", (job_id,)
            ).fetchall()
            if not segments or any(row["status"] != JobStatus.COMPLETED.value for row in segments):
                raise RuntimeError("job is not complete")
            result = {
                "schemaVersion": 1,
                "jobId": job_id,
                "sourceId": job["source_id"],
                "sourceLanguage": job["source_language"],
                "targetLanguage": job["target_language"],
                "licenseTrack": job["license_track"],
                "provenance": {
                    "glossaryRevision": job["glossary_revision"],
                    "translatorRevision": job["translator_revision"],
                    "reviewerRevision": job["reviewer_revision"],
                    "promptRevision": job["prompt_revision"],
                    "translatorProvider": job["translator_provider"],
                    "reviewerProvider": job["reviewer_provider"],
                    "translatorModel": job["translator_model"],
                    "reviewerModel": job["reviewer_model"],
                    "reviewPolicy": job["review_policy"],
                },
                "segments": [
                    {
                        "id": row["external_id"], "groupId": row["group_id"], "kind": row["kind"],
                        "sourceHash": row["source_hash"], "source": row["source_text"],
                        "translation": row["final_text"], "qa": json.loads(row["qa_json"] or "{}"),
                        "translationMetadata": json.loads(row["translation_metadata_json"] or "{}"),
                        "review": json.loads(row["review_json"] or "{}"),
                    }
                    for row in segments
                ],
            }
            encoded = json.dumps(result, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
            checksum = hashlib.sha256(encoded.encode("utf-8")).hexdigest()
            result["checksum"] = checksum
            final = json.dumps(result, ensure_ascii=False, sort_keys=True)
            connection.execute(
                "INSERT INTO snapshots(job_id,checksum,result_json,created_at) VALUES (?,?,?,?)",
                (job_id, checksum, final, _now()),
            )
            return result

    def get_snapshot(self, job_id: str) -> dict[str, Any] | None:
        with self.connect() as connection:
            row = connection.execute("SELECT result_json FROM snapshots WHERE job_id=?", (job_id,)).fetchone()
            return json.loads(row[0]) if row else None

    @staticmethod
    def _refresh_jobs(connection: sqlite3.Connection) -> None:
        job_ids = [row[0] for row in connection.execute("SELECT DISTINCT job_id FROM segments")]
        for job_id in job_ids:
            job = connection.execute("SELECT cancel_requested FROM jobs WHERE id=?", (job_id,)).fetchone()
            statuses = {row[0] for row in connection.execute("SELECT status FROM segments WHERE job_id=?", (job_id,))}
            active = statuses & {
                JobStatus.QUEUED.value, JobStatus.RETRY_WAIT.value, JobStatus.TRANSLATING.value,
                JobStatus.TRANSLATED.value, JobStatus.CHECKING.value, JobStatus.REVISING.value,
            }
            if JobStatus.REVISING.value in active:
                status = JobStatus.REVISING.value
            elif JobStatus.CHECKING.value in active:
                status = JobStatus.CHECKING.value
            elif JobStatus.TRANSLATED.value in active:
                status = JobStatus.TRANSLATED.value
            elif JobStatus.TRANSLATING.value in active:
                status = JobStatus.TRANSLATING.value
            elif JobStatus.RETRY_WAIT.value in active:
                status = JobStatus.RETRY_WAIT.value
            elif JobStatus.QUEUED.value in active:
                status = JobStatus.QUEUED.value
            elif job["cancel_requested"] and statuses <= {"cancelled", "completed"}:
                status = JobStatus.CANCELLED.value
            elif JobStatus.DEAD_LETTER.value in statuses:
                status = JobStatus.DEAD_LETTER.value
            elif JobStatus.NEEDS_HUMAN.value in statuses:
                status = JobStatus.NEEDS_HUMAN.value
            elif statuses == {JobStatus.COMPLETED.value}:
                status = JobStatus.COMPLETED.value
            else:
                status = JobStatus.QUEUED.value
            connection.execute("UPDATE jobs SET status=?,updated_at=? WHERE id=?", (status, _now(), job_id))

    def metrics(self) -> dict[str, Any]:
        with self.connect() as connection:
            by_status = connection.execute("SELECT status,COUNT(*) count FROM segments GROUP BY status").fetchall()
            oldest = connection.execute(
                "SELECT MIN(created_at) FROM segments WHERE status IN ('queued','retry_wait')"
            ).fetchone()[0]
            dead_letters = connection.execute("SELECT COUNT(*) FROM segments WHERE status='dead_letter'").fetchone()[0]
            return {
                "segmentsByStatus": {row["status"]: row["count"] for row in by_status},
                "oldestQueuedAt": oldest,
                "deadLetters": dead_letters,
            }
