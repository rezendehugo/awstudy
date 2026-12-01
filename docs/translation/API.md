# Deferred Translation API v1

This API design is retained as a future extension. The first public release is CLI-only and does not install, start, bind, or publish an HTTP service.

The service accepts JSON only. Except for `/health/live`, routes require `Authorization: Bearer <token>`. Clients cannot provide model names, model paths, executable paths, or arbitrary output paths.

## Create a job

`POST /v1/jobs` returns HTTP 202.

```json
{
  "sourceId": "cloudcertprep:aif-c01:domain1",
  "sourceLanguage": "en",
  "targetLanguage": "pt-BR",
  "licenseTrack": "publishable",
  "glossaryRevision": "aws-ptbr-v1",
  "promptRevision": "review-v1",
  "segments": [
    {
      "id": "aif-q004/stem",
      "groupId": "cloudcertprep:aif-c01:aif-q004",
      "kind": "stem",
      "text": "Which evaluation metric should they use?"
    }
  ]
}
```

The response contains `jobId`, `created`, and `status`. An identical request returns the existing job with `created: false`.

## Read and control a job

- `GET /v1/jobs/{id}` returns job state and segment counts by state.
- `GET /v1/jobs/{id}/result` returns the immutable checksummed snapshot; incomplete jobs return 409.
- `POST /v1/jobs/{id}/retry` requeues only `dead_letter` and `needs_human` segments.
- `POST /v1/jobs/{id}/cancel` cancels unclaimed work and prevents new claims.

## Health and metrics

- `GET /health/live` is intentionally content-free and unauthenticated.
- `GET /health/ready` verifies database access and requires authentication.
- `GET /metrics` returns queue state without learner content and requires authentication.

## Limits

Defaults are a 1 MB request, 2,000 segments per job, 12,000 characters per segment, and 20,000 queued segments. Unknown JSON fields and unsafe IDs are rejected.
