from __future__ import annotations

import argparse
import json
import random
import re
from collections import defaultdict, deque
from pathlib import Path

NEGATION = re.compile(r"\b(not|except|least|incorrect|never)\b", re.IGNORECASE)
PROTECTED = re.compile(r"\b(AWS|Amazon|\d+(?:[.,]\d+)?%?|https?://|[A-Z]{2,}-\d+)\b")


def question_format(question: dict[str, object]) -> str:
    if question.get("type") in {"ordering", "matching"}:
        return str(question["type"])
    return "multiple-response" if question.get("isMultiAnswer") else "multiple-choice"


def length_bucket(text: str) -> str:
    words = len(text.split())
    return "short" if words < 10 else "medium" if words < 35 else "long"


def main() -> None:
    parser = argparse.ArgumentParser(description="Create a deterministic, balanced PT-BR review candidate set")
    parser.add_argument("source", type=Path, nargs="+", help="question-bank domain JSON files")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--size", type=int, default=180)
    parser.add_argument("--seed", type=int, default=1972)
    args = parser.parse_args()
    buckets: dict[tuple[str, ...], list[dict[str, object]]] = defaultdict(list)
    for path in args.source:
        certification = path.parent.name
        for question in json.loads(path.read_text(encoding="utf-8")):
            fmt = question_format(question)
            fields = [("stem", question["question"]), ("explanation", question["explanation"])]
            fields.extend(("option", value) for value in question.get("options", {}).values())
            fields.extend(("match-choice", value) for value in question.get("targets", {}).values())
            for index, (kind, text_value) in enumerate(fields):
                text = str(text_value)
                record = {
                    "id": f"{certification}:{question['id']}:{kind}:{index}", "kind": kind, "text": text,
                    "metadata": {"certification": certification, "format": fmt,
                                 "length": length_bucket(text), "negation": bool(NEGATION.search(text)),
                                 "protectedValue": bool(PROTECTED.search(text))},
                    "reference": None,
                }
                meta = record["metadata"]
                key = (certification, fmt, kind, meta["length"], str(meta["negation"]), str(meta["protectedValue"]))
                buckets[key].append(record)
    randomizer = random.Random(args.seed)
    queues = []
    for key in sorted(buckets):
        randomizer.shuffle(buckets[key])
        queues.append(deque(buckets[key]))
    selected: list[dict[str, object]] = []
    while queues and len(selected) < args.size:
        remaining = []
        for queue in queues:
            if queue and len(selected) < args.size:
                selected.append(queue.popleft())
            if queue:
                remaining.append(queue)
        queues = remaining
    if len(selected) != args.size:
        raise RuntimeError(f"only {len(selected)} candidates available")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text("".join(json.dumps(item, ensure_ascii=False) + "\n" for item in selected), encoding="utf-8")
    print(json.dumps({"output": str(args.output), "segments": len(selected), "candidateOnly": True}, indent=2))


if __name__ == "__main__":
    main()
