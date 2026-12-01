from __future__ import annotations

import re
from dataclasses import dataclass

from .protection import DEFAULT_PROTECTED_TERMS


_ENGLISH_MARKERS = re.compile(r"\b(the|and|with|which|what|choose|following|correct|answer)\b", re.IGNORECASE)
_NUMBER = re.compile(r"\b\d+(?:[.,]\d+)?%?\b")
_NUMBER_WORDS = {
    "zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
    "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10",
}
_OFFICIAL_AWS_NAME = re.compile(
    r"^(?:Amazon|AWS|SageMaker|Microsoft)(?:\s+[A-Z0-9][A-Za-z0-9+./-]*|\s+\([A-Za-z0-9+./ -]+\))+$"
)
_SOURCE_NEGATION = re.compile(
    r"\b(?:not|no|never|without|cannot|can't|doesn't|don't|isn't|aren't|lack|lacks|lacking)\b",
    re.IGNORECASE,
)
_TARGET_NEGATION = re.compile(r"\b(?:não|nunca|jamais|sem)\b", re.IGNORECASE)
_POLARITY_RISKS = (
    (re.compile(r"\bmanual\b", re.IGNORECASE), re.compile(r"\bautomat(?:iz|ic)", re.IGNORECASE)),
    (re.compile(r"\bautomatic(?:ally)?\b", re.IGNORECASE), re.compile(r"\bmanual", re.IGNORECASE)),
    (re.compile(r"\b(?:increase|higher|raise)\b", re.IGNORECASE), re.compile(r"\b(?:diminu|reduz|menor)", re.IGNORECASE)),
    (re.compile(r"\b(?:decrease|lower|reduce)\b", re.IGNORECASE), re.compile(r"\b(?:aument|maior)", re.IGNORECASE)),
    (re.compile(r"\b(?:enable|enabled)\b", re.IGNORECASE), re.compile(r"\bdesabilit", re.IGNORECASE)),
    (re.compile(r"\b(?:disable|disabled)\b", re.IGNORECASE), re.compile(r"\bhabilit", re.IGNORECASE)),
    (re.compile(r"\b(?:include|included|including)\b", re.IGNORECASE),
     re.compile(r"\b(?:excluir|exclui|excluíd[oa]s?)\b", re.IGNORECASE)),
    (re.compile(r"\b(?:exclude|excluded|excluding)\b", re.IGNORECASE),
     re.compile(r"\b(?:incluir|inclui|incluíd[oa]s?)\b", re.IGNORECASE)),
)


def _numbers(text: str) -> list[str]:
    values = _NUMBER.findall(text)
    words = re.findall(r"\b(?:" + "|".join(_NUMBER_WORDS) + r")\b", text, flags=re.IGNORECASE)
    values.extend(_NUMBER_WORDS[word.casefold()] for word in words)
    return sorted(values)


def _contains_term(text: str, term: str) -> bool:
    return bool(re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", text, flags=re.IGNORECASE))


@dataclass(frozen=True)
class QualityReport:
    findings: tuple[str, ...]
    needs_review: bool

    def as_dict(self) -> dict[str, object]:
        return {"findings": list(self.findings), "needsReview": self.needs_review}


def inspect_translation(source: str, translated: str, confidence: float | None = None) -> QualityReport:
    findings: list[str] = []
    if not translated.strip():
        findings.append("empty-output")
    unchanged = source.strip().casefold() == translated.strip().casefold()
    official_name = bool(_OFFICIAL_AWS_NAME.fullmatch(source.strip())) or any(
        source.strip().casefold() == term.casefold()
        or source.strip().casefold().startswith(term.casefold() + " (")
        for term in DEFAULT_PROTECTED_TERMS
    )
    if unchanged and len(source.split()) > 2 and not official_name:
        findings.append("unchanged-source")
    if len(translated) < max(1, len(source) * 0.35) or len(translated) > max(20, len(source) * 3.0):
        findings.append("length-anomaly")
    if _numbers(source) != _numbers(translated):
        findings.append("number-mismatch")
    for term in DEFAULT_PROTECTED_TERMS:
        if _contains_term(source, term) and not _contains_term(translated, term):
            findings.append("protected-term-missing")
            break
    word_count = max(1, len(translated.split()))
    if not official_name and len(_ENGLISH_MARKERS.findall(translated)) / word_count > 0.18:
        findings.append("probable-english-output")
    if bool(_SOURCE_NEGATION.search(source)) != bool(_TARGET_NEGATION.search(translated)):
        findings.append("negation-mismatch")
    if any(source_pattern.search(source) and target_pattern.search(translated)
           for source_pattern, target_pattern in _POLARITY_RISKS):
        findings.append("semantic-polarity-risk")
    if confidence is not None and confidence < 0.55:
        findings.append("low-confidence")
    unique = tuple(dict.fromkeys(findings))
    return QualityReport(unique, bool(unique))
