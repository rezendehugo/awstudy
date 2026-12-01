from __future__ import annotations

import json
from collections.abc import Sequence
from pathlib import Path

from ..models import ReviewOutput


def parse_review_response(raw: str, draft: str) -> ReviewOutput:
    try:
        start, end = raw.find("{"), raw.rfind("}")
        if start < 0 or end < start:
            raise ValueError("reviewer did not return JSON")
        value = json.loads(raw[start:end + 1])
        disposition = value["disposition"]
        if disposition not in {"accept", "revise", "needs_human"}:
            raise ValueError("invalid disposition")
        text = value["text"]
        if not isinstance(text, str) or not text.strip():
            raise ValueError("empty reviewed text")
        reasons = tuple(str(item) for item in value.get("reason_codes", []))
        preserved = value.get("protected_terms_preserved") is True
        return ReviewOutput(disposition, text.strip(), reasons, preserved)
    except (KeyError, TypeError, ValueError, json.JSONDecodeError):
        return ReviewOutput("needs_human", draft, ("invalid-reviewer-response",), False)


class QwenMlxReviewer:
    model_id = "Qwen/Qwen3-1.7B"
    license_track = "publishable"

    def __init__(self, model_path: Path, revision: str):
        if not model_path.is_dir():
            raise FileNotFoundError(f"local quantized reviewer not found: {model_path}")
        self.model_revision = revision
        try:
            from mlx_lm import generate, load
        except ImportError as error:
            raise RuntimeError("approved MLX-LM runtime is not installed") from error
        self._generate = generate
        self._model, self._tokenizer = load(str(model_path))

    def review(self, source: str, draft: str, findings: Sequence[str]) -> ReviewOutput:
        schema_instruction = (
            "Return exactly one JSON object with only these required keys: "
            "disposition (accept|revise|needs_human), text (the complete PT-BR result), "
            "reason_codes (array of short strings), and protected_terms_preserved (boolean). "
            "Do not echo source, draft, or automated_findings keys. Do not use Markdown. "
            "Example: {\"disposition\":\"accept\",\"text\":\"Texto em português.\","
            "\"reason_codes\":[],\"protected_terms_preserved\":true}"
        )
        messages = [
            {"role": "system", "content": (
                "You are a conservative English to Brazilian Portuguese translation reviewer for AWS study material. "
                "Correct meaning is more important than stylistic variety. Never reverse or invent meaning. "
                "Check negation and contrasts such as manual/automatic, enable/disable, include/exclude, "
                "increase/decrease, with/without, and correct/incorrect. "
                "Official AWS, Amazon, and SageMaker product names must remain exactly as written in the source; "
                "an unchanged official product name is a correct PT-BR result. Preserve identifiers, numbers, code, "
                "URLs, placeholders, and acronyms exactly. If the draft is already accurate, accept it verbatim. "
                "Preserve every paragraph and factual statement from the source; never summarize or omit material. "
                "Use these terminology choices: agentic AI = IA agêntica; feature serving = disponibilização de "
                "atributos; On-Demand = Sob demanda; prompt engineering = engenharia de prompts; adversarial "
                "prompting = prompting adversarial; Provisioned Throughput = throughput provisionado. "
                "Set protected_terms_preserved to true only when every such value is present unchanged. "
                "Use needs_human when meaning cannot be established confidently. "
                + schema_instruction
            )},
            {"role": "user", "content": json.dumps({
                "source": source, "draft": draft, "automated_findings": list(findings)
            }, ensure_ascii=False)},
        ]
        prompt = self._tokenizer.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=True, enable_thinking=False
        )
        raw = self._generate(self._model, self._tokenizer, prompt=prompt, max_tokens=1536, verbose=False)
        parsed = parse_review_response(raw, draft)
        if parsed.reason_codes != ("invalid-reviewer-response",):
            return ReviewOutput(
                parsed.disposition, parsed.text, parsed.reason_codes, parsed.protected_terms_preserved,
                {"reviewAttempts": 1},
            )
        repair_messages = [
            {"role": "system", "content": schema_instruction},
            {"role": "user", "content": json.dumps({
                "task": "Repair the invalid reviewer response into the required schema.",
                "source": source,
                "draft": draft,
                "automated_findings": list(findings),
                "invalid_response": raw,
            }, ensure_ascii=False)},
        ]
        repair_prompt = self._tokenizer.apply_chat_template(
            repair_messages, tokenize=False, add_generation_prompt=True, enable_thinking=False
        )
        repaired_raw = self._generate(
            self._model, self._tokenizer, prompt=repair_prompt, max_tokens=1536, verbose=False
        )
        repaired = parse_review_response(repaired_raw, draft)
        return ReviewOutput(
            repaired.disposition, repaired.text, repaired.reason_codes, repaired.protected_terms_preserved,
            {"reviewAttempts": 2},
        )
