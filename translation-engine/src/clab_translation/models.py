from __future__ import annotations

from dataclasses import asdict, dataclass, field
from enum import StrEnum
from typing import Any


class JobStatus(StrEnum):
    QUEUED = "queued"
    TRANSLATING = "translating"
    TRANSLATED = "translated"
    CHECKING = "checking"
    REVISING = "revising"
    COMPLETED = "completed"
    RETRY_WAIT = "retry_wait"
    NEEDS_HUMAN = "needs_human"
    CANCELLED = "cancelled"
    DEAD_LETTER = "dead_letter"


class LicenseTrack(StrEnum):
    PUBLISHABLE = "publishable"
    RESEARCH_ONLY = "research-only"


@dataclass(frozen=True)
class SegmentInput:
    id: str
    text: str
    kind: str = "text"
    group_id: str | None = None


@dataclass(frozen=True)
class JobInput:
    source_id: str
    source_language: str
    target_language: str
    segments: tuple[SegmentInput, ...]
    license_track: LicenseTrack = LicenseTrack.PUBLISHABLE
    glossary_revision: str = "aws-ptbr-v1"
    translator_revision: str = "unset"
    reviewer_revision: str = "unset"
    prompt_revision: str = "review-v1"
    translator_provider: str = "fake"
    reviewer_provider: str = "none"
    translator_model: str = "fake"
    reviewer_model: str = "none"
    review_policy: str = "flagged"


@dataclass(frozen=True)
class TranslationOutput:
    text: str
    confidence: float | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class ReviewOutput:
    disposition: str
    text: str
    reason_codes: tuple[str, ...] = ()
    protected_terms_preserved: bool = True
    metadata: dict[str, Any] = field(default_factory=dict)

    def as_dict(self) -> dict[str, Any]:
        return asdict(self)
