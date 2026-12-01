# Translation Engine

Translation Engine is an Apache-2.0, local-first CLI for finite datasets. It can translate with one provider, validate protected values deterministically, and review selected results with a second provider.

The engine is independent from the Cloud Certification Lab. It reads generic JSONL and never imports application code. The study app integration lives in `../scripts/`.

## Safety defaults

- Local providers are the default.
- Remote processing is blocked unless both `--allow-remote` and `--confirm-remote` are supplied.
- An explicit remote model and external `OPENAI_API_KEY` are required.
- The CLI prints a preflight and enforces token, request, and dollar caps before submission.
- Learner text is not written to ordinary logs.
- Publishable and research-only work use separate databases.
- Exports are immutable, checksummed snapshots and remain labeled as machine drafts.

## JSONL contract

Each input line contains a stable ID and source text. `kind` and `groupId` are optional.

```json
{"id":"question-1.stem","groupId":"question-1","kind":"stem","text":"Which service is appropriate?"}
```

## Commands

```text
translate init
translate providers
translate estimate INPUT.jsonl
translate run INPUT.jsonl --translator local-opus --reviewer local-qwen
translate status JOB_ID
translate retry JOB_ID
translate export JOB_ID OUTPUT.json
translate benchmark CANDIDATE.jsonl --limit 50
translate report JOB_ID reports/run
```

OpenAI translation and review are optional and independent. The first invocation prints the preflight and stops. Re-run with `--confirm-remote` only after reviewing it. Asynchronous Batch API files can be prepared without credentials with `translate batch prepare`; submission, status, and download remain explicit remote actions.

## Local data

By default, databases and models live outside Git under `~/.local/share/translation-engine/`. Override them with `TRANSLATION_ENGINE_DB` and `TRANSLATION_ENGINE_MODEL_ROOT`. Credentials must remain in environment variables or a secret manager, never project files.

## Development without model packages

```text
PYTHONPATH=src python3 -m unittest discover -s tests -v
PYTHONPATH=src python3 -m clab_translation.cli providers
```

See `../docs/translation/MACHINE-CHANGE-APPROVAL.md` before creating the project environment or downloading any model.
