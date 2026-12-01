from __future__ import annotations

from typing import Protocol, Sequence

from ..models import ReviewOutput, TranslationOutput


class Translator(Protocol):
    model_id: str
    model_revision: str
    license_track: str

    def translate(self, texts: Sequence[str], target_language: str) -> list[TranslationOutput]: ...


class Reviewer(Protocol):
    model_id: str
    model_revision: str
    license_track: str

    def review(self, source: str, draft: str, findings: Sequence[str]) -> ReviewOutput: ...
