from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


def _integer(name: str, default: int) -> int:
    value = int(os.environ.get(name, default))
    if value <= 0:
        raise ValueError(f"{name} must be positive")
    return value


@dataclass(frozen=True)
class Settings:
    database_path: Path
    bearer_token: str = ""
    host: str = "127.0.0.1"
    port: int = 8787
    max_request_bytes: int = 1_000_000
    max_segments_per_job: int = 2_000
    max_segment_characters: int = 12_000
    max_queued_segments: int = 20_000
    lease_seconds: int = 120
    max_attempts: int = 5
    model_root: Path = Path.home() / ".local/share/translation-engine/models"
    translator_model_id: str = "Helsinki-NLP/opus-mt-tc-big-en-pt"
    translator_revision: str = "9f2863d807ecf91a374bdbecb8d01e402e90622e"
    reviewer_model_id: str = "Qwen/Qwen3-1.7B"
    reviewer_revision: str = "70d244cc86ccca08cf5af4e1e306ecf908b1ad5e"
    runtime_license_track: str = "publishable"

    @classmethod
    def from_environment(cls, *, require_api_token: bool = False) -> "Settings":
        token = os.environ.get("CLAB_TRANSLATION_API_TOKEN", "")
        if require_api_token and len(token) < 32:
            raise ValueError("CLAB_TRANSLATION_API_TOKEN must contain at least 32 characters")
        host = os.environ.get("CLAB_TRANSLATION_HOST", "127.0.0.1")
        if host not in {"127.0.0.1", "::1", "localhost"}:
            raise ValueError("The translation API must bind to localhost; use Tailscale Serve for private access")
        runtime_track = os.environ.get("CLAB_RUNTIME_LICENSE_TRACK", "publishable")
        if runtime_track not in {"publishable", "research-only"}:
            raise ValueError("CLAB_RUNTIME_LICENSE_TRACK must be publishable or research-only")
        default_database = "translation.sqlite3" if runtime_track == "publishable" else "translation-research.sqlite3"
        return cls(
            database_path=Path(os.environ.get(
                "CLAB_TRANSLATION_DB",
                str(Path.home() / ".local/share/translation-engine" / default_database),
            )).expanduser(),
            bearer_token=token,
            host=host,
            port=_integer("CLAB_TRANSLATION_PORT", 8787),
            max_request_bytes=_integer("CLAB_TRANSLATION_MAX_REQUEST_BYTES", 1_000_000),
            max_segments_per_job=_integer("CLAB_TRANSLATION_MAX_SEGMENTS", 2_000),
            max_segment_characters=_integer("CLAB_TRANSLATION_MAX_SEGMENT_CHARS", 12_000),
            max_queued_segments=_integer("CLAB_TRANSLATION_MAX_QUEUE", 20_000),
            lease_seconds=_integer("CLAB_TRANSLATION_LEASE_SECONDS", 120),
            max_attempts=_integer("CLAB_TRANSLATION_MAX_ATTEMPTS", 5),
            model_root=Path(os.environ.get(
                "CLAB_TRANSLATION_MODEL_ROOT",
                str(Path.home() / ".local/share/translation-engine/models"),
            )).expanduser(),
            translator_model_id="Helsinki-NLP/opus-mt-tc-big-en-pt",
            translator_revision=os.environ.get(
                "CLAB_TRANSLATOR_REVISION", "9f2863d807ecf91a374bdbecb8d01e402e90622e"
            ),
            reviewer_model_id="Qwen/Qwen3-1.7B",
            reviewer_revision=os.environ.get(
                "CLAB_REVIEWER_REVISION", "70d244cc86ccca08cf5af4e1e306ecf908b1ad5e"
            ),
            runtime_license_track=runtime_track,
        )
