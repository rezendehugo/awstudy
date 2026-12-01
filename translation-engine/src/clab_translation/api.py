from __future__ import annotations

import hmac
import json
import shutil
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field, field_validator

from .config import Settings
from .database import TranslationDatabase
from .models import JobInput, LicenseTrack, SegmentInput


class SegmentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(min_length=1, max_length=240, pattern=r"^[A-Za-z0-9._:/-]+$")
    text: str = Field(min_length=1)
    kind: str = Field(default="text", min_length=1, max_length=80)
    groupId: str | None = Field(default=None, max_length=240)


class JobRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sourceId: str = Field(min_length=1, max_length=240, pattern=r"^[A-Za-z0-9._:/-]+$")
    sourceLanguage: Literal["en"] = "en"
    targetLanguage: Literal["pt-BR"] = "pt-BR"
    licenseTrack: LicenseTrack = LicenseTrack.PUBLISHABLE
    glossaryRevision: str = Field(default="aws-ptbr-v1", max_length=120)
    promptRevision: str = Field(default="review-v1", max_length=120)
    segments: list[SegmentRequest]

    @field_validator("segments")
    @classmethod
    def unique_segment_ids(cls, segments: list[SegmentRequest]) -> list[SegmentRequest]:
        identifiers = [segment.id for segment in segments]
        if len(set(identifiers)) != len(identifiers):
            raise ValueError("segment IDs must be unique within a job")
        return segments


def create_app(settings: Settings | None = None, database: TranslationDatabase | None = None) -> FastAPI:
    active_settings = settings or Settings.from_environment()
    active_database = database or TranslationDatabase(active_settings.database_path)
    active_database.initialize()
    app = FastAPI(
        title="Cloud Certification Lab Translation API",
        version="1.0.0",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )

    async def enforce_request_size(request: Request) -> None:
        length = request.headers.get("content-length")
        if length and int(length) > active_settings.max_request_bytes:
            raise HTTPException(status_code=413, detail="request body is too large")

    def authorize(authorization: Annotated[str | None, Header()] = None) -> None:
        prefix = "Bearer "
        supplied = authorization[len(prefix):] if authorization and authorization.startswith(prefix) else ""
        if not hmac.compare_digest(supplied, active_settings.bearer_token):
            raise HTTPException(status_code=401, detail="authentication required")

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        return response

    @app.get("/health/live")
    def live() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/health/ready", dependencies=[Depends(authorize)])
    def ready() -> dict[str, object]:
        active_database.metrics()
        expected = {
            "opus-mt-tc-big-en-pt": active_settings.translator_revision,
            "qwen3-1.7b-mlx-4bit": active_settings.reviewer_revision,
        }
        models: dict[str, bool] = {}
        for directory, revision in expected.items():
            manifest = active_settings.model_root / directory / "clab-model-manifest.json"
            try:
                models[directory] = json.loads(manifest.read_text(encoding="utf-8")).get("revision") == revision
            except (OSError, ValueError):
                models[directory] = False
        free_bytes = shutil.disk_usage(active_settings.database_path.parent).free
        if not all(models.values()) or free_bytes < 500_000_000:
            raise HTTPException(status_code=503, detail={
                "status": "not-ready", "database": True, "models": models, "freeBytes": free_bytes,
            })
        return {"status": "ready", "database": True, "models": models, "freeBytes": free_bytes}

    @app.get("/metrics", dependencies=[Depends(authorize)])
    def metrics() -> dict[str, object]:
        return active_database.metrics()

    @app.post(
        "/v1/jobs", status_code=status.HTTP_202_ACCEPTED,
        dependencies=[Depends(authorize), Depends(enforce_request_size)],
    )
    def create_job(payload: JobRequest) -> dict[str, object]:
        if not payload.segments or len(payload.segments) > active_settings.max_segments_per_job:
            raise HTTPException(status_code=422, detail="segment count is outside the permitted range")
        if any(len(segment.text) > active_settings.max_segment_characters for segment in payload.segments):
            raise HTTPException(status_code=422, detail="a segment exceeds the character limit")
        if payload.licenseTrack.value != active_settings.runtime_license_track:
            raise HTTPException(status_code=409, detail="job license track does not match this isolated runtime")
        job = JobInput(
            source_id=payload.sourceId,
            source_language=payload.sourceLanguage,
            target_language=payload.targetLanguage,
            license_track=payload.licenseTrack,
            glossary_revision=payload.glossaryRevision,
            translator_revision=active_settings.translator_revision,
            reviewer_revision=active_settings.reviewer_revision,
            prompt_revision=payload.promptRevision,
            segments=tuple(SegmentInput(
                id=item.id, text=item.text, kind=item.kind, group_id=item.groupId
            ) for item in payload.segments),
        )
        try:
            job_id, created = active_database.create_job(job, active_settings.max_queued_segments)
        except OverflowError as error:
            raise HTTPException(status_code=429, detail=str(error)) from error
        return {"jobId": job_id, "created": created, "status": "queued"}

    @app.get("/v1/jobs/{job_id}", dependencies=[Depends(authorize)])
    def get_job(job_id: str) -> dict[str, object]:
        job = active_database.get_job(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="job not found")
        return job

    @app.get("/v1/jobs/{job_id}/result", dependencies=[Depends(authorize)])
    def result(job_id: str) -> dict[str, object]:
        snapshot = active_database.get_snapshot(job_id)
        if snapshot:
            return snapshot
        job = active_database.get_job(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="job not found")
        if job["status"] != "completed":
            raise HTTPException(status_code=409, detail="job is not complete")
        return active_database.build_snapshot(job_id)

    @app.post("/v1/jobs/{job_id}/retry", dependencies=[Depends(authorize)])
    def retry(job_id: str) -> dict[str, object]:
        if not active_database.get_job(job_id):
            raise HTTPException(status_code=404, detail="job not found")
        return {"jobId": job_id, "segmentsQueued": active_database.retry_job(job_id)}

    @app.post("/v1/jobs/{job_id}/cancel", dependencies=[Depends(authorize)])
    def cancel(job_id: str) -> dict[str, object]:
        if not active_database.get_job(job_id):
            raise HTTPException(status_code=404, detail="job not found")
        return {"jobId": job_id, "cancelRequested": active_database.request_cancel(job_id)}

    return app
