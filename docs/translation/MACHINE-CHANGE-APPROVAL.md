# Machine-change record and pending approvals

The Python environment described below was explicitly approved and installed on 2026-10-01. No model has been downloaded, no credential has been used, no paid API call has occurred, and no service or Tailscale route has been created. The model and live-provider sections remain pending approval.

## Installed runtime change

- Owner/distribution: Python Software Foundation CPython, already managed by the user’s existing pyenv installation.
- Executable: `/Users/hugo/.pyenv/shims/python3`.
- Verified version: Python `3.13.13` on Apple arm64.
- Environment path: `study-app/translation-engine/.venv` (approximately 470 MB after installation).
- Installation method after approval: `python3 -m venv`, then the environment’s `pip` using `translation-engine/requirements-macos-arm64.lock`, followed by an editable install of this local package with `--no-deps`.
- The incomplete Python 3.14 environment was replaced after approval. A temporary rollback copy is at `/tmp/translation-engine-venv-backup.fvQA0S/incomplete-python314-venv`. System Python, Homebrew Python, pyenv configuration, shell startup files, and global packages were untouched.
- Executables created inside the environment include `translate`, `pytest`, `transformers`, `huggingface-cli` dependencies, and model runtime tools. Nothing is registered globally.

Resolver dry-run on 2026-10-01 selected the pinned third-party set for CPython 3.13/macOS arm64. That exact lock was installed and `pip check` reported no broken requirements. The reviewed set is in `translation-engine/requirements-macos-arm64.lock`. Primary runtime identities are:

| Official package | Version | Official index | Purpose |
| --- | ---: | --- | --- |
| `ctranslate2` | 4.8.2 | `https://pypi.org/project/ctranslate2/4.8.2/` | OPUS inference |
| `transformers` | 5.17.0 | `https://pypi.org/project/transformers/5.17.0/` | tokenizer and conversion |
| `sentencepiece` | 0.2.2 | `https://pypi.org/project/sentencepiece/0.2.2/` | Marian tokenization |
| `mlx` | 0.32.3 | `https://pypi.org/project/mlx/0.32.3/` | Apple Silicon compute |
| `mlx-lm` | 0.31.3 | `https://pypi.org/project/mlx-lm/0.31.3/` | local Qwen inference |
| `pytest` | 9.1.1 | `https://pypi.org/project/pytest/9.1.1/` | tests |
| `sacrebleu` | 2.6.0 | `https://pypi.org/project/sacrebleu/2.6.0/` | optional benchmark |
| `psutil` | 7.2.2 | `https://pypi.org/project/psutil/7.2.2/` | optional memory metrics |

Package installation contacts `https://pypi.org/simple` and `https://files.pythonhosted.org`. It transmits ordinary download metadata such as IP address, TLS/request headers, package names, and versions. It does not transmit prompts, learner content, repository files, or credentials. Pip’s normal cache may be updated outside the project environment.

Rollback: remove only `study-app/translation-engine/.venv` and move the temporary backup directory above back to `.venv`. The backup contains only the former `pyvenv.cfg` and `.gitignore`.

## Model download and conversion record

The two pinned model source sets were explicitly approved and downloaded on 2026-10-01 without authentication. No learner text was transmitted.

### Translator

- Owner/model: `Helsinki-NLP/opus-mt-tc-big-en-pt`.
- Official URL: `https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-en-pt`.
- Revision: `9f2863d807ecf91a374bdbecb8d01e402e90622e`.
- License: CC-BY-4.0.
- Inspected selected download: approximately 468 MB, including `model.safetensors` at 465,035,080 bytes.
- Destination: `~/.local/share/translation-engine/models/opus-mt-tc-big-en-pt`.
- Local conversion: CTranslate2 `int8_float32`; no remote code.
- Current state: source safetensors and tokenizer files are downloaded and validated. Conversion is pending because the CTranslate2 converter requires PyTorch, which was not part of the approved package lock and has not been installed.

### Reviewer

- Owner/model: `Qwen/Qwen3-1.7B`.
- Official URL: `https://huggingface.co/Qwen/Qwen3-1.7B`.
- Revision: `70d244cc86ccca08cf5af4e1e306ecf908b1ad5e`.
- License: Apache-2.0.
- Inspected selected source assets: approximately 4.08 GB before four-bit conversion.
- Destination: `~/.local/share/translation-engine/models/qwen3-1.7b-mlx-4bit`.
- Local conversion: MLX four-bit; safetensors only; no remote code.
- Current state: converted successfully to a 934 MB four-bit MLX model and passed a structured local review smoke test. Its manifest records the pinned source revision and source/output SHA-256 hashes. The temporary source download is still present; no automatic cleanup ran.

Model downloads contact `https://huggingface.co` and transmit normal download request metadata, not study text. Runtime inference is local. Each destination must contain `translation-engine-model.json` with the exact source revision before the CLI accepts it.

Rollback: remove only the two named model directories. Generated databases and source files remain intact.

## Data, network, and credentials

- Publishable database: `~/.local/share/translation-engine/translation.sqlite3`.
- Research-only database: `~/.local/share/translation-engine/translation-research.sqlite3`.
- Models: `~/.local/share/translation-engine/models/`.
- Generated study staging: `study-app/work/translation-staging/`.
- No listening socket, daemon, LaunchAgent, container, Tailscale route, or public endpoint is part of this release.
- Optional OpenAI use contacts `https://api.openai.com/v1` only after explicit CLI flags and requires `OPENAI_API_KEY` outside project files. Submitted segments and prompts leave the machine; actual model and usage are recorded. No live request is approved by this document.

## Approval boundary

The Python environment has been approved and completed. Model downloads require a separate explicit approval. Any live OpenAI smoke test requires another approval naming the model, affected segments, and sub-dollar cap.
