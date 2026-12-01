from __future__ import annotations

import json
from pathlib import Path
from statistics import mean
from typing import Any

from .database import TranslationDatabase


def build_report(
    database: TranslationDatabase, job_id: str, *, input_price_per_million: float = 0.25,
    output_price_per_million: float = 2.0,
) -> dict[str, Any]:
    job = database.get_job(job_id)
    if not job:
        raise KeyError("job not found")
    segments = database.list_segments(job_id)
    edits: list[float] = []
    findings: dict[str, int] = {}
    input_tokens = output_tokens = 0
    for segment in segments:
        draft = segment.get("draft_text") or ""
        final = segment.get("final_text") or ""
        if draft and final:
            edits.append(0.0 if draft == final else 1.0)
        qa = json.loads(segment.get("qa_json") or "{}")
        initial = qa.get("initial", qa)
        for finding in initial.get("findings", []):
            findings[finding] = findings.get(finding, 0) + 1
        metadata = json.loads(segment.get("translation_metadata_json") or "{}")
        usage = metadata.get("usage", {})
        input_tokens += int(usage.get("input_tokens", 0) or 0)
        output_tokens += int(usage.get("output_tokens", 0) or 0)
        review = json.loads(segment.get("review_json") or "{}")
        review_usage = review.get("metadata", {}).get("usage", {})
        input_tokens += int(review_usage.get("input_tokens", 0) or 0)
        output_tokens += int(review_usage.get("output_tokens", 0) or 0)
    actual_cost = input_tokens / 1_000_000 * input_price_per_million + output_tokens / 1_000_000 * output_price_per_million
    return {
        "schemaVersion": 1, "jobId": job_id, "status": job["status"],
        "sourceId": job["source_id"], "segments": len(segments), "counts": job["counts"],
        "providers": {
            "translator": job["translator_provider"], "reviewer": job["reviewer_provider"],
            "translatorModel": job["translator_model"], "reviewerModel": job["reviewer_model"],
        },
        "reviewerEditRate": round(mean(edits), 4) if edits else None,
        "qaFindings": dict(sorted(findings.items())),
        "actualRemoteUsage": {"inputTokens": input_tokens, "outputTokens": output_tokens,
                              "costUsd": round(actual_cost, 6),
                              "inputPricePerMillion": input_price_per_million,
                              "outputPricePerMillion": output_price_per_million},
    }


def markdown(report: dict[str, Any]) -> str:
    lines = ["# Translation run report", "", f"- Job: `{report['jobId']}`",
             f"- Status: **{report['status']}**", f"- Source: `{report['sourceId']}`",
             f"- Segments: {report['segments']}",
             f"- Translator: `{report['providers']['translator']}` / `{report['providers']['translatorModel']}`",
             f"- Reviewer: `{report['providers']['reviewer']}` / `{report['providers']['reviewerModel']}`",
             f"- Reviewer edit rate: {report['reviewerEditRate']}", "", "## State counts", ""]
    lines.extend(f"- {name}: {count}" for name, count in sorted(report["counts"].items()))
    lines.extend(["", "## QA findings", ""])
    lines.extend(f"- {name}: {count}" for name, count in report["qaFindings"].items())
    if not report["qaFindings"]:
        lines.append("- None")
    lines.extend(["", "## Remote usage", "", f"- Input tokens: {report['actualRemoteUsage']['inputTokens']}",
                  f"- Output tokens: {report['actualRemoteUsage']['outputTokens']}", ""])
    return "\n".join(lines)


def write_report(database: TranslationDatabase, job_id: str, output: Path, **pricing: float) -> tuple[Path, Path]:
    report = build_report(database, job_id, **pricing)
    base = output.with_suffix("")
    json_path, markdown_path = base.with_suffix(".json"), base.with_suffix(".md")
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_text(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    markdown_path.write_text(markdown(report), encoding="utf-8")
    return json_path, markdown_path
