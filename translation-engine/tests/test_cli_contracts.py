from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from clab_translation.datasets import deduplicate, read_jsonl
from clab_translation.estimates import estimate
from clab_translation.models import SegmentInput
from clab_translation.providers.openai import response_body, translation_batch_requests, write_batch_requests


class CliContractTests(unittest.TestCase):
    def test_jsonl_rejects_duplicate_ids(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "input.jsonl"
            path.write_text('{"id":"one","text":"First"}\n{"id":"one","text":"Second"}\n', encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "duplicate segment id"):
                read_jsonl(path)

    def test_deduplication_keeps_stable_aliases(self):
        unique, aliases = deduplicate((
            SegmentInput("one", "Same"), SegmentInput("two", "Same"), SegmentInput("three", "Different"),
        ))
        self.assertEqual([item.id for item in unique], ["one", "three"])
        self.assertEqual(aliases, {"two": "one"})

    def test_cost_estimate_applies_batch_discount(self):
        immediate = estimate(["x" * 4000], input_price_per_million=1, output_price_per_million=1)
        batch = estimate(["x" * 4000], input_price_per_million=1, output_price_per_million=1,
                         price_multiplier=0.5)
        self.assertEqual(batch.estimated_total_cost_usd, immediate.estimated_total_cost_usd / 2)

    def test_openai_response_uses_strict_schema_without_storage(self):
        schema = {"type": "object", "properties": {}, "additionalProperties": False}
        body = response_body("explicit-model", "instructions", {"text": "value"}, schema)
        self.assertEqual(body["model"], "explicit-model")
        self.assertFalse(body["store"])
        self.assertTrue(body["text"]["format"]["strict"])

    def test_batch_file_has_unique_ids_and_responses_endpoint(self):
        requests = translation_batch_requests([("one", "First"), ("two", "Second")], "gpt-test", 1)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "batch.jsonl"
            write_batch_requests(path, "gpt-test", requests)
            rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
        self.assertEqual(len({row["custom_id"] for row in rows}), 2)
        self.assertTrue(all(row["url"] == "/v1/responses" for row in rows))
        self.assertTrue(all(row["body"]["model"] == "gpt-test" for row in rows))


if __name__ == "__main__":
    unittest.main()
