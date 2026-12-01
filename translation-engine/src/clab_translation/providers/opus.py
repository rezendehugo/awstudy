from __future__ import annotations

from collections.abc import Sequence
import math
from pathlib import Path

from ..models import TranslationOutput


class OpusCTranslate2Translator:
    model_id = "Helsinki-NLP/opus-mt-tc-big-en-pt"
    license_track = "publishable"

    def __init__(self, model_path: Path, revision: str):
        if not model_path.is_dir():
            raise FileNotFoundError(f"local converted model not found: {model_path}")
        self.model_revision = revision
        try:
            import ctranslate2
            from transformers import AutoTokenizer
        except ImportError as error:
            raise RuntimeError("approved CTranslate2 and Transformers runtimes are not installed") from error
        tokenizer_path = model_path / "tokenizer"
        if not tokenizer_path.is_dir():
            raise FileNotFoundError(f"local OPUS tokenizer assets not found: {tokenizer_path}")
        self._tokenizer = AutoTokenizer.from_pretrained(
            str(tokenizer_path), local_files_only=True, trust_remote_code=False
        )
        self._translator = ctranslate2.Translator(str(model_path), device="cpu", compute_type="int8_float32")

    def translate(self, texts: Sequence[str], target_language: str) -> list[TranslationOutput]:
        if target_language != "pt-BR":
            raise ValueError("the approved OPUS model adapter supports only pt-BR")
        encoded = []
        for text in texts:
            tagged = f">>pob<< {text}"
            encoded.append(self._tokenizer.convert_ids_to_tokens(self._tokenizer.encode(tagged)))
        results = self._translator.translate_batch(
            encoded, beam_size=1, max_batch_size=32, return_scores=True
        )
        outputs: list[TranslationOutput] = []
        for result in results:
            token_ids = self._tokenizer.convert_tokens_to_ids(result.hypotheses[0])
            text = self._tokenizer.decode(token_ids, skip_special_tokens=True)
            score = max(0.0, min(1.0, math.exp(float(result.scores[0])))) if result.scores else None
            outputs.append(TranslationOutput(text=text, confidence=score, metadata={"beamSize": 1}))
        return outputs
