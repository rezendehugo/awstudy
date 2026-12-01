from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

from .config import Settings
from .database import TranslationDatabase
from .datasets import deduplicate, read_jsonl
from .estimates import estimate
from .models import JobInput, LicenseTrack
from .pipeline import TranslationPipeline
from .providers.registry import PROVIDERS, reviewer as make_reviewer, translator as make_translator
from .providers.openai import OpenAIBatchClient, OpenAIClient, translation_batch_requests, write_batch_requests
from .reporting import build_report, write_report
from .quality import inspect_translation


def _settings(args: argparse.Namespace) -> Settings:
    track = getattr(args, "license_track", "publishable")
    default_name = "translation.sqlite3" if track == "publishable" else "translation-research.sqlite3"
    database = Path(getattr(args, "database", None) or os.environ.get(
        "TRANSLATION_ENGINE_DB", str(Path.home() / ".local/share/translation-engine" / default_name)
    )).expanduser()
    model_root = Path(os.environ.get(
        "TRANSLATION_ENGINE_MODEL_ROOT", str(Path.home() / ".local/share/translation-engine/models")
    )).expanduser()
    return Settings(database_path=database, model_root=model_root, runtime_license_track=track)


def _database(args: argparse.Namespace) -> TranslationDatabase:
    database = TranslationDatabase(_settings(args).database_path)
    database.initialize()
    return database


def _print(value: object) -> None:
    print(json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True))


def _remote_preflight(args: argparse.Namespace, texts: list[str]) -> None:
    if args.translator != "openai" and args.reviewer != "openai":
        return
    if not args.allow_remote:
        raise SystemExit("remote processing is disabled; inspect `translate estimate`, then pass --allow-remote")
    if not args.openai_model:
        raise SystemExit("--openai-model is required for remote processing")
    remote_stages = int(args.translator == "openai") + int(args.reviewer == "openai")
    estimated_inputs = texts * remote_stages
    value = estimate(estimated_inputs, batch_size=args.batch_size, input_price_per_million=args.input_price,
                     output_price_per_million=args.output_price)
    _print({"remotePreflight": value.as_dict(), "model": args.openai_model,
            "segmentsAffected": len(texts), "remoteStages": remote_stages, "provider": "OpenAI Responses API"})
    if value.estimated_input_tokens > args.max_input_tokens:
        raise SystemExit("preflight exceeds --max-input-tokens")
    if value.estimated_output_tokens > args.max_output_tokens:
        raise SystemExit("preflight exceeds --max-output-tokens")
    if value.estimated_requests > args.max_requests:
        raise SystemExit("preflight exceeds --max-requests")
    if value.estimated_total_cost_usd > args.max_dollars:
        raise SystemExit("preflight exceeds --max-dollars")
    if not args.confirm_remote:
        raise SystemExit("preflight passed; rerun with --confirm-remote to submit learner text")


def _run(args: argparse.Namespace) -> None:
    source_segments = read_jsonl(args.input)
    if args.limit is not None:
        if args.limit <= 0:
            raise SystemExit("--limit must be positive")
        source_segments = source_segments[:args.limit]
    segments, aliases = deduplicate(source_segments) if args.deduplicate else (source_segments, {})
    _remote_preflight(args, [segment.text for segment in segments])
    settings = _settings(args)
    translator = make_translator(args.translator, settings, model=args.openai_model, allow_remote=args.allow_remote)
    reviewer = make_reviewer(args.reviewer, settings, model=args.openai_model, allow_remote=args.allow_remote)
    database = TranslationDatabase(settings.database_path)
    database.initialize()
    job = JobInput(
        source_id=args.source_id or args.input.stem, source_language="en", target_language="pt-BR",
        segments=segments, license_track=LicenseTrack(args.license_track),
        translator_revision=translator.model_revision,
        reviewer_revision=getattr(reviewer, "model_revision", "none") if reviewer else "none",
        translator_provider=args.translator, reviewer_provider=args.reviewer,
        translator_model=translator.model_id,
        reviewer_model=getattr(reviewer, "model_id", "none") if reviewer else "none",
        review_policy=args.review,
    )
    job_id, created = database.create_job(job, settings.max_queued_segments)
    pipeline = TranslationPipeline(database, settings, translator, reviewer)
    started = time.perf_counter()
    while True:
        current = database.get_job(job_id)
        if current and current["status"] in {"completed", "needs_human", "dead_letter", "cancelled"}:
            break
        if pipeline.run_once() == 0:
            time.sleep(0.05)
    elapsed = time.perf_counter() - started
    if current and current["status"] == "completed":
        database.build_snapshot(job_id)
    _print({"jobId": job_id, "created": created, "status": current["status"] if current else "unknown",
            "segments": len(segments), "deduplicatedAliases": len(aliases), "elapsedSeconds": round(elapsed, 3)})


def _benchmark(args: argparse.Namespace) -> None:
    segments = read_jsonl(args.input)
    provider = make_translator(args.translator, _settings(args), model=None, allow_remote=False)
    times: list[float] = []
    outputs = 0
    selected = segments[:args.limit]
    for offset in range(0, len(selected), args.batch_size):
        batch = selected[offset:offset + args.batch_size]
        started = time.perf_counter()
        outputs += len(provider.translate([segment.text for segment in batch], "pt-BR"))
        times.append(time.perf_counter() - started)
    elapsed = sum(times)
    result = {"provider": args.translator, "segments": outputs, "seconds": round(elapsed, 4),
              "segmentsPerSecond": round(outputs / max(elapsed, 0.000001), 3),
              "batchLatencySeconds": {"min": min(times), "max": max(times)}}
    if args.output:
        args.output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    _print(result)


def _review_revision(args: argparse.Namespace) -> None:
    settings = _settings(args)
    database = TranslationDatabase(settings.database_path)
    database.initialize()
    job_id, created, reused, queued = database.fork_for_review(args.job_id, args.prompt_revision)
    reviewer = make_reviewer(args.reviewer, settings, model=None, allow_remote=False)
    pipeline = TranslationPipeline(database, settings, None, reviewer)
    started = time.perf_counter()
    while True:
        current = database.get_job(job_id)
        if current and current["status"] in {"completed", "needs_human", "dead_letter", "cancelled"}:
            break
        if pipeline.run_once() == 0:
            time.sleep(0.05)
    elapsed = time.perf_counter() - started
    if current and current["status"] == "completed":
        database.build_snapshot(job_id)
    _print({
        "jobId": job_id,
        "sourceJobId": args.job_id,
        "created": created,
        "promptRevision": args.prompt_revision,
        "reusedCompletedSegments": reused,
        "queuedReviewSegments": queued,
        "status": current["status"] if current else "unknown",
        "elapsedSeconds": round(elapsed, 3),
    })


def _apply_review(args: argparse.Namespace) -> None:
    database = _database(args)
    rows = {row["external_id"]: row for row in database.list_segments(args.job_id)}
    resolutions: dict[str, tuple[str, dict[str, object]]] = {}
    errors: list[str] = []
    for line_number, line in enumerate(args.input.read_text(encoding="utf-8").splitlines(), start=1):
        if not line.strip():
            continue
        try:
            value = json.loads(line)
            external_id = str(value["id"])
            text = str(value["text"]).strip()
        except (KeyError, TypeError, ValueError, json.JSONDecodeError) as error:
            errors.append(f"line {line_number}: invalid resolution: {error}")
            continue
        row = rows.get(external_id)
        if not row:
            errors.append(f"line {line_number}: unknown segment {external_id}")
            continue
        if external_id in resolutions:
            errors.append(f"line {line_number}: duplicate segment {external_id}")
            continue
        report = inspect_translation(row["source_text"], text)
        protected_values = json.loads(row["protected_values_json"] or "[]")
        missing_values = [item for item in protected_values if item not in text]
        if report.needs_review:
            errors.append(f"line {line_number}: {external_id}: QA findings {list(report.findings)}")
        if missing_values:
            errors.append(f"line {line_number}: {external_id}: missing protected values {missing_values}")
        resolutions[external_id] = (text, {
            "disposition": "revise",
            "text": text,
            "reason_codes": ["codex-assisted-machine-review"],
            "protected_terms_preserved": not missing_values,
            "metadata": {
                "reviewType": "machine-assisted",
                "humanReviewed": False,
                "note": str(value.get("note", "reviewed against the English source")),
            },
        })
    if errors:
        raise SystemExit("review resolutions rejected:\n" + "\n".join(errors))
    applied = database.apply_review_resolutions(args.job_id, resolutions)
    snapshot = database.build_snapshot(args.job_id)
    _print({"jobId": args.job_id, "applied": applied, "status": "completed", "checksum": snapshot["checksum"]})


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="translate", description="Durable model-independent dataset translation CLI")
    parser.add_argument("--database", type=Path)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("init")
    commands.add_parser("providers")
    estimate_parser = commands.add_parser("estimate")
    estimate_parser.add_argument("input", type=Path)
    estimate_parser.add_argument("--batch-size", type=int, default=16)
    estimate_parser.add_argument("--input-price", type=float, default=0.25)
    estimate_parser.add_argument("--output-price", type=float, default=2.0)
    estimate_parser.add_argument("--batch-discount", action="store_true")
    run = commands.add_parser("run")
    run.add_argument("input", type=Path)
    run.add_argument("--source-id")
    run.add_argument("--translator", choices=PROVIDERS["translator"], default="local-opus")
    run.add_argument("--reviewer", choices=PROVIDERS["reviewer"], default="local-qwen")
    run.add_argument("--review", choices=("flagged", "sample", "all"), default="flagged")
    run.add_argument("--license-track", choices=("publishable", "research-only"), default="publishable")
    run.add_argument("--deduplicate", action=argparse.BooleanOptionalAction, default=True)
    run.add_argument("--batch-size", type=int, default=16)
    run.add_argument("--limit", type=int)
    run.add_argument("--allow-remote", action="store_true")
    run.add_argument("--confirm-remote", action="store_true")
    run.add_argument("--openai-model")
    run.add_argument("--input-price", type=float, default=0.25)
    run.add_argument("--output-price", type=float, default=2.0)
    run.add_argument("--max-input-tokens", type=int, default=500_000)
    run.add_argument("--max-output-tokens", type=int, default=600_000)
    run.add_argument("--max-requests", type=int, default=500)
    run.add_argument("--max-dollars", type=float, default=2.0)
    status = commands.add_parser("status")
    status.add_argument("job_id")
    retry = commands.add_parser("retry")
    retry.add_argument("job_id")
    review_revision = commands.add_parser("review-revision")
    review_revision.add_argument("job_id")
    review_revision.add_argument("--prompt-revision", default="review-v2")
    review_revision.add_argument("--reviewer", choices=PROVIDERS["reviewer"], default="local-qwen")
    review_apply = commands.add_parser("review-apply")
    review_apply.add_argument("job_id")
    review_apply.add_argument("input", type=Path)
    export = commands.add_parser("export")
    export.add_argument("job_id")
    export.add_argument("output", type=Path)
    benchmark = commands.add_parser("benchmark")
    benchmark.add_argument("input", type=Path)
    benchmark.add_argument("--translator", choices=("fake", "passthrough", "local-opus"), default="local-opus")
    benchmark.add_argument("--limit", type=int, default=50)
    benchmark.add_argument("--batch-size", type=int, default=16)
    benchmark.add_argument("--output", type=Path)
    report = commands.add_parser("report")
    report.add_argument("job_id")
    report.add_argument("output", type=Path)
    report.add_argument("--input-price", type=float, default=0.25)
    report.add_argument("--output-price", type=float, default=2.0)
    batch = commands.add_parser("batch")
    batch.add_argument("action", choices=("prepare", "submit", "status", "download"))
    batch.add_argument("--input", type=Path)
    batch.add_argument("--output", type=Path)
    batch.add_argument("--model")
    batch.add_argument("--batch-size", type=int, default=16)
    batch.add_argument("--batch-id")
    batch.add_argument("--file-id")
    batch.add_argument("--allow-remote", action="store_true")
    batch.add_argument("--confirm-remote", action="store_true")
    batch.add_argument("--input-price", type=float, default=0.25)
    batch.add_argument("--output-price", type=float, default=2.0)
    batch.add_argument("--max-input-tokens", type=int, default=500_000)
    batch.add_argument("--max-output-tokens", type=int, default=600_000)
    batch.add_argument("--max-requests", type=int, default=500)
    batch.add_argument("--max-dollars", type=float, default=2.0)
    return parser


def main() -> None:
    args = build_parser().parse_args()
    if args.command == "init":
        database = _database(args)
        _print({"database": str(database.path), "schema": 2})
    elif args.command == "providers":
        _print(PROVIDERS)
    elif args.command == "estimate":
        segments = read_jsonl(args.input)
        _print(estimate([segment.text for segment in segments], batch_size=args.batch_size,
                        input_price_per_million=args.input_price, output_price_per_million=args.output_price,
                        price_multiplier=0.5 if args.batch_discount else 1.0).as_dict())
    elif args.command == "run":
        _run(args)
    elif args.command == "status":
        value = _database(args).get_job(args.job_id)
        if not value:
            raise SystemExit("job not found")
        _print(value)
    elif args.command == "retry":
        _print({"retriedSegments": _database(args).retry_job(args.job_id)})
    elif args.command == "review-revision":
        _review_revision(args)
    elif args.command == "review-apply":
        _apply_review(args)
    elif args.command == "export":
        database = _database(args)
        result = database.get_snapshot(args.job_id) or database.build_snapshot(args.job_id)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        _print({"output": str(args.output), "checksum": result["checksum"]})
    elif args.command == "benchmark":
        _benchmark(args)
    elif args.command == "report":
        database = _database(args)
        pricing = {"input_price_per_million": args.input_price, "output_price_per_million": args.output_price}
        json_path, markdown_path = write_report(database, args.job_id, args.output, **pricing)
        _print({"json": str(json_path), "markdown": str(markdown_path),
                "report": build_report(database, args.job_id, **pricing)})
    elif args.command == "batch":
        if args.action == "prepare":
            if not args.input or not args.output or not args.model:
                raise SystemExit("batch prepare requires --input, --output, and --model")
            segments = read_jsonl(args.input)
            requests = translation_batch_requests([(item.id, item.text) for item in segments], args.model, args.batch_size)
            write_batch_requests(args.output, args.model, requests)
            _print({"output": str(args.output), "requests": len(requests), "segments": len(segments),
                    "remoteSubmitted": False})
        else:
            if not args.allow_remote or not args.confirm_remote or not args.model:
                raise SystemExit("remote batch actions require --allow-remote, --confirm-remote, and --model")
            client = OpenAIBatchClient(OpenAIClient(args.model))
            if args.action == "submit":
                if not args.input:
                    raise SystemExit("batch submit requires --input")
                rows = [json.loads(line) for line in args.input.read_text(encoding="utf-8").splitlines() if line.strip()]
                payloads = [str(row.get("body", {}).get("input", "")) for row in rows]
                value = estimate(payloads, batch_size=1, input_price_per_million=args.input_price,
                                 output_price_per_million=args.output_price, price_multiplier=0.5)
                _print({"remotePreflight": {**value.as_dict(), "file": str(args.input),
                                             "bytes": args.input.stat().st_size, "batchDiscount": True}})
                if len(rows) > args.max_requests or value.estimated_input_tokens > args.max_input_tokens \
                        or value.estimated_output_tokens > args.max_output_tokens \
                        or value.estimated_total_cost_usd > args.max_dollars:
                    raise SystemExit("batch preflight exceeds a configured hard limit")
                file_id = client.upload(args.input)
                _print(client.submit(file_id))
            elif args.action == "status":
                if not args.batch_id:
                    raise SystemExit("batch status requires --batch-id")
                _print(client.status(args.batch_id))
            elif args.action == "download":
                if not args.file_id or not args.output:
                    raise SystemExit("batch download requires --file-id and --output")
                _print({"output": str(client.download(args.file_id, args.output))})


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(130)
