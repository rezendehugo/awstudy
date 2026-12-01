from __future__ import annotations

from collections.abc import Sequence

from ..models import ReviewOutput, TranslationOutput


class PassthroughTranslator:
    model_id = "builtin/passthrough"
    model_revision = "1"
    license_track = "publishable"

    def translate(self, texts: Sequence[str], target_language: str) -> list[TranslationOutput]:
        return [TranslationOutput(text, 1.0, {"provider": "passthrough"}) for text in texts]


class PassthroughReviewer:
    model_id = "builtin/passthrough-reviewer"
    model_revision = "1"
    license_track = "publishable"

    def review(self, source: str, draft: str, findings: Sequence[str]) -> ReviewOutput:
        return ReviewOutput("accept", draft, tuple(findings), True, {"provider": "passthrough"})
