from __future__ import annotations

import re
from dataclasses import dataclass


DEFAULT_PROTECTED_TERMS = (
    "Amazon Bedrock",
    "Amazon CloudFront",
    "Amazon EC2",
    "Amazon EKS",
    "Amazon RDS",
    "Amazon Rekognition",
    "Amazon SageMaker",
    "Amazon S3",
    "AWS CloudFormation",
    "AWS CloudTrail",
    "AWS Identity and Access Management",
    "AWS IAM",
    "AWS Lambda",
    "AWS Organizations",
    "AWS",
)

_STRUCTURED = re.compile(
    r"`[^`]+`|https?://[^\s)]+|\$\{[^}]+\}|\{\{[^}]+\}\}|%\([^)]+\)[a-z]|\b\d+(?:[.,]\d+)?%?\b"
)
_TOKEN = re.compile(r"__CLAB_TOKEN_(\d{4})__")


@dataclass(frozen=True)
class ProtectedText:
    text: str
    values: tuple[str, ...]


def normalize(text: str) -> str:
    return "\n".join(line.rstrip() for line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n")).strip()


def protect(text: str, terms: tuple[str, ...] = DEFAULT_PROTECTED_TERMS) -> ProtectedText:
    normalized = normalize(text)
    spans: list[tuple[int, int]] = [match.span() for match in _STRUCTURED.finditer(normalized)]
    for term in sorted(terms, key=len, reverse=True):
        spans.extend(match.span() for match in re.finditer(re.escape(term), normalized, flags=re.IGNORECASE))
    merged: list[tuple[int, int]] = []
    for start, end in sorted(spans, key=lambda span: (span[0], -(span[1] - span[0]))):
        if merged and start < merged[-1][1]:
            continue
        merged.append((start, end))
    if not merged:
        return ProtectedText(normalized, ())
    output: list[str] = []
    values: list[str] = []
    cursor = 0
    for start, end in merged:
        output.append(normalized[cursor:start])
        output.append(f"__CLAB_TOKEN_{len(values):04d}__")
        values.append(normalized[start:end])
        cursor = end
    output.append(normalized[cursor:])
    return ProtectedText("".join(output), tuple(values))


def restore(text: str, values: tuple[str, ...]) -> str:
    expected = {f"{index:04d}" for index in range(len(values))}
    found = set(_TOKEN.findall(text))
    if found != expected:
        missing = sorted(expected - found)
        unexpected = sorted(found - expected)
        raise ValueError(f"protected token mismatch; missing={missing}, unexpected={unexpected}")
    restored = text
    for index, value in enumerate(values):
        restored = restored.replace(f"__CLAB_TOKEN_{index:04d}__", value)
    return normalize(restored)
