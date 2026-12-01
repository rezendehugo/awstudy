from __future__ import annotations

from pathlib import Path

from ..config import Settings
from .fake import FakeReviewer, FakeTranslator
from .openai import OpenAIClient, OpenAIReviewer, OpenAITranslator
from .opus import OpusCTranslate2Translator
from .passthrough import PassthroughReviewer, PassthroughTranslator
from .qwen import QwenMlxReviewer

PROVIDERS = {
    "translator": ("fake", "passthrough", "local-opus", "openai"),
    "reviewer": ("none", "fake", "passthrough", "local-qwen", "openai"),
}


def _required_revision(path: Path) -> str:
    import json
    manifest = path / "translation-engine-model.json"
    if not manifest.is_file():
        raise RuntimeError(f"approved model manifest is missing: {manifest}")
    value = json.loads(manifest.read_text(encoding="utf-8"))
    revision = value.get("revision")
    if not isinstance(revision, str) or len(revision) < 12:
        raise RuntimeError(f"invalid model revision manifest: {manifest}")
    return revision


def translator(name: str, settings: Settings, *, model: str | None = None, allow_remote: bool = False):
    if name == "fake":
        return FakeTranslator()
    if name == "passthrough":
        return PassthroughTranslator()
    if name == "local-opus":
        path = settings.model_root / "opus-mt-tc-big-en-pt"
        return OpusCTranslate2Translator(path, _required_revision(path))
    if name == "openai":
        if not allow_remote:
            raise ValueError("OpenAI is disabled; pass --allow-remote after reviewing the preflight")
        return OpenAITranslator(OpenAIClient(model or ""))
    raise ValueError(f"unknown translator provider: {name}")


def reviewer(name: str, settings: Settings, *, model: str | None = None, allow_remote: bool = False):
    if name == "none":
        return None
    if name == "fake":
        return FakeReviewer()
    if name == "passthrough":
        return PassthroughReviewer()
    if name == "local-qwen":
        path = settings.model_root / "qwen3-1.7b-mlx-4bit"
        return QwenMlxReviewer(path, _required_revision(path))
    if name == "openai":
        if not allow_remote:
            raise ValueError("OpenAI is disabled; pass --allow-remote after reviewing the preflight")
        return OpenAIReviewer(OpenAIClient(model or ""))
    raise ValueError(f"unknown reviewer provider: {name}")
