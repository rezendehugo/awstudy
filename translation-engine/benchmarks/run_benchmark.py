from __future__ import annotations

import argparse
import json
import statistics
import time
from pathlib import Path

from clab_translation.protection import protect, restore
from clab_translation.quality import inspect_translation


def main() -> None:
    parser = argparse.ArgumentParser(description="Benchmark an approved local translation adapter")
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--adapter", choices=("opus",), default="opus")
    parser.add_argument("--model-path", type=Path, required=True)
    parser.add_argument("--revision", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.adapter == "opus":
        from clab_translation.providers.opus import OpusCTranslate2Translator
        adapter = OpusCTranslate2Translator(args.model_path, args.revision)
    records = [json.loads(line) for line in args.dataset.read_text(encoding="utf-8").splitlines() if line.strip()]
    results = []
    latencies = []
    started = time.perf_counter()
    for record in records:
        protected = protect(record["source"])
        item_started = time.perf_counter()
        output = adapter.translate([protected.text], "pt-BR")[0]
        translated = restore(output.text, protected.values)
        latencies.append(time.perf_counter() - item_started)
        qa = inspect_translation(record["source"], translated, output.confidence)
        results.append({**record, "candidate": translated, "qa": qa.as_dict(), "confidence": output.confidence})
    elapsed = time.perf_counter() - started
    summary = {
        "adapter": args.adapter,
        "modelRevision": args.revision,
        "segments": len(results),
        "elapsedSeconds": elapsed,
        "segmentsPerSecond": len(results) / elapsed if elapsed else 0,
        "p50LatencyMs": statistics.median(latencies) * 1_000 if latencies else 0,
        "p95LatencyMs": sorted(latencies)[max(0, int(len(latencies) * .95) - 1)] * 1_000 if latencies else 0,
        "qaFailureRate": sum(bool(item["qa"]["needsReview"]) for item in results) / len(results) if results else 0,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps({"summary": summary, "results": results}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
