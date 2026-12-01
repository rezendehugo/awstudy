from __future__ import annotations

from collections.abc import Sequence

from ..models import ReviewOutput, TranslationOutput


class FakeTranslator:
    model_id = "test/fake-translator"
    model_revision = "test-v1"
    license_track = "publishable"

    def translate(self, texts: Sequence[str], target_language: str) -> list[TranslationOutput]:
        return [TranslationOutput(f"PT-BR: {text}", 0.99) for text in texts]


class FakeReviewer:
    model_id = "test/fake-reviewer"
    model_revision = "test-v1"
    license_track = "publishable"

    def review(self, source: str, draft: str, findings: Sequence[str]) -> ReviewOutput:
        return ReviewOutput("revise", f"Revisado: {draft}", tuple(findings), True)
