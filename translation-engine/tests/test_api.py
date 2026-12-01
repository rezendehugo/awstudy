from __future__ import annotations

import importlib.util
import tempfile
import unittest
from pathlib import Path


HAS_API_RUNTIME = all(importlib.util.find_spec(name) for name in ("fastapi", "pydantic"))


@unittest.skipUnless(HAS_API_RUNTIME, "approved API runtime is not installed")
class ApiContractTests(unittest.TestCase):
    def setUp(self):
        from fastapi.testclient import TestClient
        from clab_translation.api import create_app
        from clab_translation.config import Settings
        from clab_translation.database import TranslationDatabase

        self.directory = tempfile.TemporaryDirectory()
        database = TranslationDatabase(Path(self.directory.name) / "api.sqlite3")
        self.settings = Settings(database.path, "s" * 32, max_segments_per_job=2)
        self.client = TestClient(create_app(self.settings, database))
        self.headers = {"Authorization": f"Bearer {self.settings.bearer_token}"}

    def tearDown(self):
        self.directory.cleanup()

    def test_private_routes_require_bearer_token(self):
        self.assertEqual(self.client.get("/metrics").status_code, 401)
        self.assertEqual(self.client.get("/metrics", headers=self.headers).status_code, 200)

    def test_job_submission_is_idempotent(self):
        body = {
            "sourceId": "bank-v1",
            "sourceLanguage": "en",
            "targetLanguage": "pt-BR",
            "segments": [{"id": "q1.stem", "kind": "stem", "groupId": "q1", "text": "Question"}],
        }
        first = self.client.post("/v1/jobs", headers=self.headers, json=body)
        second = self.client.post("/v1/jobs", headers=self.headers, json=body)
        self.assertEqual(first.status_code, 202)
        self.assertTrue(first.json()["created"])
        self.assertFalse(second.json()["created"])
        self.assertEqual(first.json()["jobId"], second.json()["jobId"])

    def test_arbitrary_fields_and_paths_are_rejected(self):
        body = {
            "sourceId": "../../private",
            "segments": [{"id": "q1", "text": "Question"}],
            "modelPath": "/tmp/untrusted",
        }
        response = self.client.post("/v1/jobs", headers=self.headers, json=body)
        self.assertEqual(response.status_code, 422)

    def test_license_tracks_are_isolated_by_runtime(self):
        from fastapi.testclient import TestClient
        from clab_translation.api import create_app
        from clab_translation.config import Settings
        from clab_translation.database import TranslationDatabase

        database = TranslationDatabase(Path(self.directory.name) / "research.sqlite3")
        settings = Settings(database.path, "s" * 32, runtime_license_track="research-only")
        client = TestClient(create_app(settings, database))
        response = client.post(
            "/v1/jobs",
            headers=self.headers,
            json={"sourceId": "bank", "segments": [{"id": "q1", "text": "Question"}]},
        )
        self.assertEqual(response.status_code, 409)


if __name__ == "__main__":
    unittest.main()
