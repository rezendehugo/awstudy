from __future__ import annotations

import json
from pathlib import Path

from .models import SegmentInput
from .protection import normalize


def read_jsonl(path: Path) -> tuple[SegmentInput, ...]:
    segments: list[SegmentInput] = []
    seen_ids: set[str] = set()
    with path.open(encoding="utf-8") as source:
        for line_number, raw in enumerate(source, start=1):
            if not raw.strip():
                continue
            try:
                value = json.loads(raw)
                segment_id = str(value["id"])
                text = normalize(str(value["text"]))
            except (KeyError, TypeError, ValueError, json.JSONDecodeError) as error:
                raise ValueError(f"invalid JSONL at line {line_number}: {error}") from error
            if not segment_id or not text:
                raise ValueError(f"line {line_number} requires non-empty id and text")
            if segment_id in seen_ids:
                raise ValueError(f"duplicate segment id: {segment_id}")
            seen_ids.add(segment_id)
            segments.append(SegmentInput(
                id=segment_id,
                text=text,
                kind=str(value.get("kind", "text")),
                group_id=str(value["groupId"]) if value.get("groupId") is not None else None,
            ))
    if not segments:
        raise ValueError("dataset contains no segments")
    return tuple(segments)


def deduplicate(segments: tuple[SegmentInput, ...]) -> tuple[tuple[SegmentInput, ...], dict[str, str]]:
    canonical: list[SegmentInput] = []
    by_text: dict[str, str] = {}
    aliases: dict[str, str] = {}
    for segment in segments:
        existing = by_text.get(segment.text)
        if existing is None:
            by_text[segment.text] = segment.id
            canonical.append(segment)
        else:
            aliases[segment.id] = existing
    return tuple(canonical), aliases


def write_jsonl(path: Path, rows: list[dict[str, object]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as destination:
        for row in rows:
            destination.write(json.dumps(row, ensure_ascii=False, sort_keys=True) + "\n")
