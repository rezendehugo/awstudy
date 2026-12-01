from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from clab_translation.config import Settings
from clab_translation.database import TranslationDatabase, job_idempotency_key, source_hash
from clab_translation.models import JobInput, LicenseTrack, ReviewOutput, SegmentInput, TranslationOutput
from clab_translation.pipeline import TranslationPipeline, translate_preserving_tokens
from clab_translation.protection import protect, restore
from clab_translation.quality import inspect_translation
from clab_translation.providers.qwen import QwenMlxReviewer, parse_review_response


class PreservingTranslator:
    model_id = "test/preserving"
    model_revision = "test-revision"
    license_track = "publishable"

    def translate(self, texts, target_language):
        return [TranslationOutput(text.replace("Which", "Qual").replace("service", "serviço"), 0.95) for text in texts]


class AcceptingReviewer:
    model_id = "test/reviewer"
    model_revision = "test-revision"
    license_track = "publishable"

    def review(self, source, draft, findings):
        return ReviewOutput("accept", draft, tuple(findings), True)


class TranslationCoreTests(unittest.TestCase):
    def test_protected_tokens_never_reach_translation_provider(self):
        class RecordingTranslator:
            def __init__(self):
                self.seen = []

            def translate(self, texts, target_language):
                self.seen.extend(texts)
                return [TranslationOutput(text.upper(), 0.8) for text in texts]

        provider = RecordingTranslator()
        output = translate_preserving_tokens(
            provider, ["Use __CLAB_TOKEN_0000__ for __CLAB_TOKEN_0001__."], "pt-BR"
        )[0]
        self.assertTrue(all("__CLAB_TOKEN_" not in text for text in provider.seen))
        self.assertEqual(output.text, "USE __CLAB_TOKEN_0000__ FOR __CLAB_TOKEN_0001__." )

    def test_protection_prefers_longest_overlapping_aws_term(self):
        protected = protect("Use AWS CloudTrail for target 2.")
        self.assertEqual(protected.values[0], "AWS CloudTrail")
        provider = PreservingTranslator()
        translated = translate_preserving_tokens(provider, [protected.text], "pt-BR")[0]
        restored = restore(translated.text, protected.values)
        self.assertIn("AWS CloudTrail", restored)
        self.assertIn(" 2", restored)

    def test_protected_values_round_trip(self):
        source = "Which Amazon S3 option costs 20% at https://example.test and uses `${ID}`?"
        protected = protect(source)
        self.assertNotIn("Amazon S3", protected.text)
        self.assertNotIn("20%", protected.text)
        self.assertEqual(restore(protected.text, protected.values), source)

    def test_missing_protected_token_is_rejected(self):
        protected = protect("Use AWS Lambda for 10 requests")
        with self.assertRaisesRegex(ValueError, "protected token mismatch"):
            restore(protected.text.replace("__CLAB_TOKEN_0000__", ""), protected.values)

    def test_quality_detects_numbers_and_untranslated_output(self):
        report = inspect_translation("Choose the correct answer with 20 items", "Choose the correct answer with 21 items")
        self.assertIn("number-mismatch", report.findings)
        self.assertIn("probable-english-output", report.findings)

    def test_quality_allows_unchanged_official_aws_product_names(self):
        report = inspect_translation("Amazon SageMaker Ground Truth", "Amazon SageMaker Ground Truth")
        self.assertNotIn("unchanged-source", report.findings)
        self.assertFalse(report.needs_review)
        iam = inspect_translation(
            "AWS Identity and Access Management (IAM)", "AWS Identity and Access Management (IAM)"
        )
        self.assertFalse(iam.needs_review)

    def test_quality_uses_term_boundaries_and_normalizes_small_written_numbers(self):
        laws = inspect_translation("Local education privacy laws", "Leis locais de privacidade educacional")
        category = inspect_translation(
            "Network cables are category six or higher", "Os cabos de rede são de categoria 6 ou superior"
        )
        self.assertNotIn("protected-term-missing", laws.findings)
        self.assertNotIn("number-mismatch", category.findings)

    def test_quality_flags_negation_and_semantic_polarity_changes(self):
        negation = inspect_translation("Which option does not retain data?", "Qual opção retém dados?")
        polarity = inspect_translation("Manual record keeping", "Manutenção de registros automatizados")
        self.assertIn("negation-mismatch", negation.findings)
        self.assertIn("semantic-polarity-risk", polarity.findings)

    def test_review_revision_reuses_completed_segments_and_requeues_only_holds(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            request = JobInput(
                "bank", "en", "pt-BR",
                (SegmentInput("done", "Completed text"), SegmentInput("held", "Held text")),
                prompt_revision="review-v1",
            )
            job_id, _ = database.create_job(request, 100)
            with database.transaction() as connection:
                connection.execute(
                    "UPDATE segments SET status='completed',draft_text='Concluído',final_text='Concluído' "
                    "WHERE job_id=? AND external_id='done'", (job_id,),
                )
                connection.execute(
                    "UPDATE segments SET status='needs_human',draft_text='Retido' "
                    "WHERE job_id=? AND external_id='held'", (job_id,),
                )
                database._refresh_jobs(connection)
            revised_id, created, reused, queued = database.fork_for_review(job_id, "review-v2")
            self.assertTrue(created)
            self.assertEqual((reused, queued), (1, 1))
            rows = {row["external_id"]: row for row in database.list_segments(revised_id)}
            self.assertEqual(rows["done"]["status"], "completed")
            self.assertEqual(rows["done"]["final_text"], "Concluído")
            self.assertEqual(rows["held"]["status"], "translated")
            self.assertIsNone(rows["held"]["final_text"])

    def test_review_resolutions_require_the_exact_held_set(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            request = JobInput("bank", "en", "pt-BR", (SegmentInput("held", "Held text"),))
            job_id, _ = database.create_job(request, 10)
            with database.transaction() as connection:
                connection.execute(
                    "UPDATE segments SET status='needs_human',draft_text='Texto retido' WHERE job_id=?",
                    (job_id,),
                )
                database._refresh_jobs(connection)
            with self.assertRaisesRegex(ValueError, "exactly match"):
                database.apply_review_resolutions(job_id, {})
            applied = database.apply_review_resolutions(job_id, {
                "held": ("Texto revisado", {"reviewType": "machine-assisted", "humanReviewed": False})
            })
            self.assertEqual(applied, 1)
            self.assertEqual(database.get_job(job_id)["status"], "completed")

    def test_idempotency_key_changes_with_source(self):
        base = JobInput("bank", "en", "pt-BR", (SegmentInput("q1", "First"),))
        changed = JobInput("bank", "en", "pt-BR", (SegmentInput("q1", "Second"),))
        self.assertNotEqual(job_idempotency_key(base), job_idempotency_key(changed))

    def test_database_deduplicates_identical_jobs(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            request = JobInput("bank", "en", "pt-BR", (SegmentInput("q1", "Question"),))
            first, created = database.create_job(request, 100)
            second, created_again = database.create_job(request, 100)
            self.assertTrue(created)
            self.assertFalse(created_again)
            self.assertEqual(first, second)

    def test_pipeline_produces_immutable_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            settings = Settings(
                database_path=database.path,
                bearer_token="x" * 32,
                max_attempts=2,
                lease_seconds=30,
            )
            job = JobInput(
                "bank-v1", "en", "pt-BR",
                (SegmentInput("q1.stem", "Which AWS service handles 20 requests?", "stem", "q1"),),
                LicenseTrack.PUBLISHABLE,
                translator_revision="test-translator",
                reviewer_revision="test-reviewer",
            )
            job_id, _ = database.create_job(job, 100)
            pipeline = TranslationPipeline(database, settings, PreservingTranslator(), AcceptingReviewer(), "test-worker")
            for _ in range(4):
                pipeline.run_once()
            current = database.get_job(job_id)
            self.assertEqual(current["status"], "completed")
            result = database.build_snapshot(job_id)
            self.assertEqual(result["licenseTrack"], "publishable")
            self.assertEqual(result["segments"][0]["sourceHash"], source_hash(job.segments[0].text))
            self.assertTrue(result["checksum"])
            self.assertEqual(database.get_snapshot(job_id), result)
            self.assertEqual(database.build_snapshot(job_id), result)

    def test_queue_capacity_applies_before_insert(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            request = JobInput("bank", "en", "pt-BR", (SegmentInput("a", "A"), SegmentInput("b", "B")))
            with self.assertRaises(OverflowError):
                database.create_job(request, 1)

    def test_research_track_is_recorded(self):
        with tempfile.TemporaryDirectory() as directory:
            database = TranslationDatabase(Path(directory) / "translation.sqlite3")
            database.initialize()
            request = JobInput(
                "experiment", "en", "pt-BR", (SegmentInput("a", "A"),), LicenseTrack.RESEARCH_ONLY
            )
            job_id, _ = database.create_job(request, 10)
            self.assertEqual(database.get_job(job_id)["license_track"], "research-only")

    def test_structured_reviewer_response_is_strict(self):
        accepted = parse_review_response(
            '```json\n{"disposition":"revise","text":"Use Amazon S3.","reason_codes":["fluency"],"protected_terms_preserved":true}\n```',
            "draft",
        )
        self.assertEqual(accepted.disposition, "revise")
        self.assertTrue(accepted.protected_terms_preserved)
        rejected = parse_review_response("not json", "original draft")
        self.assertEqual(rejected.disposition, "needs_human")
        self.assertEqual(rejected.text, "original draft")

    def test_qwen_reviewer_repairs_one_invalid_schema_then_stops(self):
        class Tokenizer:
            def apply_chat_template(self, messages, **kwargs):
                return json.dumps(messages)

        responses = iter([
            '{"source":"echoed instead of reviewed"}',
            '{"disposition":"revise","text":"Texto corrigido.","reason_codes":["schema-repair"],"protected_terms_preserved":true}',
        ])
        reviewer = object.__new__(QwenMlxReviewer)
        reviewer._model = object()
        reviewer._tokenizer = Tokenizer()
        reviewer._generate = lambda *args, **kwargs: next(responses)
        result = reviewer.review("Source", "Rascunho", ["low-confidence"])
        self.assertEqual(result.disposition, "revise")
        self.assertEqual(result.text, "Texto corrigido.")
        self.assertEqual(result.metadata["reviewAttempts"], 2)


if __name__ == "__main__":
    unittest.main()
