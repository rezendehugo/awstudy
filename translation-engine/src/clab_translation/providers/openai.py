from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from ..models import ReviewOutput, TranslationOutput
from .qwen import parse_review_response

API_ROOT = "https://api.openai.com/v1"


def _output_text(response: dict[str, Any]) -> str:
    chunks: list[str] = []
    for item in response.get("output", []):
        if item.get("type") != "message":
            continue
        for content in item.get("content", []):
            if content.get("type") == "output_text" and isinstance(content.get("text"), str):
                chunks.append(content["text"])
    if not chunks:
        raise RuntimeError("OpenAI response did not contain output_text")
    return "".join(chunks)


@dataclass(frozen=True)
class RemoteLimits:
    max_input_tokens: int
    max_output_tokens: int
    max_requests: int
    max_dollars: float


class OpenAIClient:
    def __init__(self, model: str, *, api_key: str | None = None, timeout: float = 120):
        if not model:
            raise ValueError("an explicit OpenAI model is required")
        self.model = model
        self.api_key = api_key or os.environ.get("OPENAI_API_KEY", "")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY must be supplied outside project files")
        self.timeout = timeout

    def request(self, path: str, payload: dict[str, Any], method: str = "POST") -> dict[str, Any]:
        request = urllib.request.Request(
            API_ROOT + path,
            data=json.dumps(payload).encode("utf-8") if payload else None,
            method=method,
            headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            body = error.read().decode("utf-8", errors="replace")[:1000]
            raise RuntimeError(f"OpenAI API returned HTTP {error.code}: {body}") from error

    def raw_request(self, path: str, *, data: bytes | None, content_type: str, method: str = "POST") -> bytes:
        request = urllib.request.Request(
            API_ROOT + path, data=data, method=method,
            headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": content_type},
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            body = error.read().decode("utf-8", errors="replace")[:1000]
            raise RuntimeError(f"OpenAI API returned HTTP {error.code}: {body}") from error

    def response(self, instructions: str, input_value: dict[str, Any], schema: dict[str, Any]) -> dict[str, Any]:
        payload = response_body(self.model, instructions, input_value, schema)
        return self.request("/responses", payload)


def response_body(model: str, instructions: str, input_value: dict[str, Any], schema: dict[str, Any]) -> dict[str, Any]:
    return {
            "model": model,
            "store": False,
            "instructions": instructions,
            "input": json.dumps(input_value, ensure_ascii=False),
            "text": {"format": {"type": "json_schema", "name": "translation_result", "strict": True, "schema": schema}},
        }


class OpenAIBatchClient:
    def __init__(self, client: OpenAIClient):
        self.client = client

    def upload(self, path: Path) -> str:
        boundary = f"translation-engine-{uuid.uuid4().hex}"
        body = bytearray()
        for name, value in (("purpose", b"batch"),):
            body.extend(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n".encode())
            body.extend(value + b"\r\n")
        body.extend(f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{path.name}\"\r\n".encode())
        body.extend(b"Content-Type: application/jsonl\r\n\r\n")
        body.extend(path.read_bytes())
        body.extend(f"\r\n--{boundary}--\r\n".encode())
        value = json.loads(self.client.raw_request(
            "/files", data=bytes(body), content_type=f"multipart/form-data; boundary={boundary}"
        ))
        return str(value["id"])

    def submit(self, input_file_id: str, *, description: str = "translation-engine") -> dict[str, Any]:
        return self.client.request("/batches", {
            "input_file_id": input_file_id, "endpoint": "/v1/responses",
            "completion_window": "24h", "metadata": {"description": description},
        })

    def status(self, batch_id: str) -> dict[str, Any]:
        return self.client.request(f"/batches/{batch_id}", {}, method="GET")

    def download(self, file_id: str, output: Path) -> Path:
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_bytes(self.client.raw_request(f"/files/{file_id}/content", data=None,
                                                   content_type="application/json", method="GET"))
        return output


_TRANSLATION_SCHEMA = {
    "type": "object",
    "properties": {"translations": {"type": "array", "items": {"type": "string"}}},
    "required": ["translations"],
    "additionalProperties": False,
}


def translation_batch_requests(texts: Sequence[tuple[str, str]], model: str, batch_size: int = 16) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for offset in range(0, len(texts), batch_size):
        batch = texts[offset:offset + batch_size]
        result.append({
            "id": f"translate-{offset:06d}",
            "body": response_body(
                model,
                "Translate each item to Brazilian Portuguese. Preserve tokens, identifiers, numbers, URLs, code, and product names exactly. Return only the schema.",
                {"target_language": "pt-BR", "items": [{"id": item_id, "text": text} for item_id, text in batch]},
                _TRANSLATION_SCHEMA,
            ),
        })
    return result

_REVIEW_SCHEMA = {
    "type": "object",
    "properties": {
        "disposition": {"type": "string", "enum": ["accept", "revise", "needs_human"]},
        "text": {"type": "string"},
        "reason_codes": {"type": "array", "items": {"type": "string"}},
        "protected_terms_preserved": {"type": "boolean"},
    },
    "required": ["disposition", "text", "reason_codes", "protected_terms_preserved"],
    "additionalProperties": False,
}


class OpenAITranslator:
    license_track = "publishable"

    def __init__(self, client: OpenAIClient):
        self.client = client
        self.model_id = client.model
        self.model_revision = client.model

    def translate(self, texts: Sequence[str], target_language: str) -> list[TranslationOutput]:
        response = self.client.response(
            "Translate each item to Brazilian Portuguese. Preserve tokens, identifiers, numbers, URLs, code, and product names exactly. Return only the schema.",
            {"target_language": target_language, "texts": list(texts)},
            _TRANSLATION_SCHEMA,
        )
        value = json.loads(_output_text(response))
        translations = value.get("translations", [])
        if len(translations) != len(texts):
            raise RuntimeError("OpenAI translator returned the wrong number of translations")
        usage = response.get("usage", {})
        actual_model = response.get("model", self.client.model)
        return [TranslationOutput(str(text), None, {
            "provider": "openai", "requestedModel": self.client.model,
            "actualModel": actual_model, "responseId": response.get("id"), "usage": usage,
        }) for text in translations]


class OpenAIReviewer:
    license_track = "publishable"

    def __init__(self, client: OpenAIClient):
        self.client = client
        self.model_id = client.model
        self.model_revision = client.model

    def review(self, source: str, draft: str, findings: Sequence[str]) -> ReviewOutput:
        response = self.client.response(
            "Review an English to Brazilian Portuguese translation. Preserve tokens, identifiers, numbers, URLs, code, and product names. Return only the schema.",
            {"source": source, "draft": draft, "automated_findings": list(findings)},
            _REVIEW_SCHEMA,
        )
        result = parse_review_response(_output_text(response), draft)
        return ReviewOutput(
            result.disposition, result.text, result.reason_codes, result.protected_terms_preserved,
            {"provider": "openai", "requestedModel": self.client.model,
             "actualModel": response.get("model", self.client.model), "responseId": response.get("id"),
             "usage": response.get("usage", {})},
        )


def write_batch_requests(path: Path, model: str, requests: Sequence[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as destination:
        for index, item in enumerate(requests):
            body = dict(item["body"])
            body["model"] = model
            destination.write(json.dumps({
                "custom_id": str(item.get("id", f"request-{index}")),
                "method": "POST",
                "url": "/v1/responses",
                "body": body,
            }, ensure_ascii=False) + "\n")
