from __future__ import annotations

import json
import logging
import time
import uuid
import re
from collections.abc import Callable

from .config import Settings
from .database import TranslationDatabase
from .models import JobStatus, TranslationOutput
from .protection import protect, restore
from .providers.base import Reviewer, Translator
from .quality import inspect_translation

LOGGER = logging.getLogger("clab_translation.pipeline")
PROTECTED_TOKEN = re.compile(r"(__CLAB_TOKEN_\d{4}__)")


def translate_preserving_tokens(translator: Translator, texts: list[str], target_language: str) -> list[TranslationOutput]:
    layouts: list[list[tuple[bool, object]]] = []
    fragments: list[str] = []
    for text in texts:
        layout: list[tuple[bool, object]] = []
        for part in PROTECTED_TOKEN.split(text):
            if not part:
                continue
            if PROTECTED_TOKEN.fullmatch(part):
                layout.append((True, part))
            else:
                whitespace = re.fullmatch(r"(\s*)(.*?)(\s*)", part, flags=re.DOTALL)
                if whitespace is None:
                    raise RuntimeError("unable to preserve fragment whitespace")
                prefix, content, suffix = whitespace.groups()
                if not content:
                    layout.append((True, part))
                    continue
                index = len(fragments)
                fragments.append(content)
                layout.append((False, (index, prefix, suffix)))
        layouts.append(layout)
    translated = translator.translate(fragments, target_language) if fragments else []
    results: list[TranslationOutput] = []
    for layout in layouts:
        pieces: list[str] = []
        outputs: list[TranslationOutput] = []
        for protected, value in layout:
            if protected:
                pieces.append(str(value))
            else:
                index, prefix, suffix = value
                output = translated[int(index)]
                pieces.append(f"{prefix}{output.text}{suffix}")
                outputs.append(output)
        confidences = [item.confidence for item in outputs if item.confidence is not None]
        usage: dict[str, int] = {}
        for item in outputs:
            for key, value in item.metadata.get("usage", {}).items():
                if isinstance(value, int):
                    usage[key] = usage.get(key, 0) + value
        metadata = {"translatedFragments": len(outputs)}
        if outputs:
            metadata.update({key: value for key, value in outputs[0].metadata.items() if key != "usage"})
        if usage:
            metadata["usage"] = usage
        results.append(TranslationOutput("".join(pieces), min(confidences) if confidences else None, metadata))
    return results


class TranslationPipeline:
    def __init__(
        self,
        database: TranslationDatabase,
        settings: Settings,
        translator: Translator | None,
        reviewer: Reviewer | None,
        worker_id: str | None = None,
    ):
        self.database = database
        self.settings = settings
        self.translator = translator
        self.reviewer = reviewer
        self.worker_id = worker_id or f"worker-{uuid.uuid4()}"

    def run_translation_batch(self, limit: int = 16) -> int:
        if self.translator is None:
            return 0
        rows = self.database.claim(
            self.worker_id,
            (JobStatus.QUEUED.value, JobStatus.RETRY_WAIT.value),
            JobStatus.TRANSLATING.value,
            limit,
            self.settings.lease_seconds,
        )
        if not rows:
            return 0
        prepared = [protect(row["source_text"]) for row in rows]
        try:
            outputs = translate_preserving_tokens(self.translator, [item.text for item in prepared], "pt-BR")
            if len(outputs) != len(rows):
                raise RuntimeError("translator returned the wrong number of segments")
        except Exception as error:
            for row in rows:
                self.database.fail_segment(
                    row["row_id"], self.worker_id, type(error).__name__, self.settings.max_attempts
                )
            return len(rows)
        for row, protected, output in zip(rows, prepared, outputs, strict=True):
            try:
                restored = restore(output.text, protected.values)
                self.database.update_segment(
                    row["row_id"], self.worker_id, JobStatus.TRANSLATED.value,
                    protected_text=protected.text,
                    protected_values_json=json.dumps(protected.values, ensure_ascii=False),
                    draft_text=restored,
                    confidence=output.confidence,
                    translation_metadata_json=json.dumps(output.metadata, ensure_ascii=False, sort_keys=True),
                )
            except Exception as error:
                self.database.fail_segment(
                    row["row_id"], self.worker_id, type(error).__name__, self.settings.max_attempts
                )
        return len(rows)

    def run_quality_batch(self, limit: int = 32) -> int:
        rows = self.database.claim(
            self.worker_id, (JobStatus.TRANSLATED.value,), JobStatus.CHECKING.value,
            limit, self.settings.lease_seconds,
        )
        for row in rows:
            report = inspect_translation(row["source_text"], row["draft_text"], row["confidence"])
            job = self.database.get_job(row["job_id"])
            policy = job["review_policy"] if job else "flagged"
            selected_sample = policy == "sample" and int(row["source_hash"][:8], 16) % 10 == 0
            needs_review = report.needs_review or policy == "all" or selected_sample
            status = (
                JobStatus.NEEDS_HUMAN.value if needs_review and self.reviewer is None
                else JobStatus.REVISING.value if needs_review
                else JobStatus.COMPLETED.value
            )
            self.database.update_segment(
                row["row_id"], self.worker_id, status,
                final_text=None if report.needs_review else row["draft_text"],
                qa_json=json.dumps(report.as_dict(), ensure_ascii=False, sort_keys=True),
            )
        return len(rows)

    def run_review_batch(self, limit: int = 4) -> int:
        if self.reviewer is None:
            return 0
        rows = self.database.claim(
            self.worker_id, (JobStatus.REVISING.value,), JobStatus.REVISING.value,
            limit, self.settings.lease_seconds,
        )
        for row in rows:
            try:
                qa = json.loads(row["qa_json"] or "{}")
                review = self.reviewer.review(row["source_text"], row["draft_text"], qa.get("findings", []))
                second_report = inspect_translation(row["source_text"], review.text)
                accepted = (
                    review.disposition in {"accept", "revise"}
                    and review.protected_terms_preserved
                    and not second_report.needs_review
                )
                status = JobStatus.COMPLETED.value if accepted else JobStatus.NEEDS_HUMAN.value
                combined_qa = {
                    "initial": qa,
                    "postReview": second_report.as_dict(),
                }
                self.database.update_segment(
                    row["row_id"], self.worker_id, status,
                    final_text=review.text,
                    qa_json=json.dumps(combined_qa, ensure_ascii=False, sort_keys=True),
                    review_json=json.dumps(review.as_dict(), ensure_ascii=False, sort_keys=True),
                )
            except Exception as error:
                self.database.fail_segment(
                    row["row_id"], self.worker_id, type(error).__name__, self.settings.max_attempts
                )
        return len(rows)

    def run_once(self) -> int:
        translated = self.run_translation_batch()
        checked = self.run_quality_batch()
        reviewed = self.run_review_batch()
        return translated + checked + reviewed

    def run_forever(
        self,
        stage: str,
        stop: Callable[[], bool] | None = None,
        idle_seconds: float = 0.25,
    ) -> None:
        if stage not in {"translation", "review"}:
            raise ValueError("worker stage must be translation or review")
        should_stop = stop or (lambda: False)
        while not should_stop():
            processed = (
                self.run_translation_batch() + self.run_quality_batch()
                if stage == "translation"
                else self.run_review_batch()
            )
            if not processed:
                time.sleep(idle_seconds)
