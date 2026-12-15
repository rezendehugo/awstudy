import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  AIB_C01_COMMUNITY_COMMIT,
  AIB_C01_COMMUNITY_REPOSITORY,
  AIF_C01_V11_FOCUS_OBJECTIVES,
  READINESS_PERCENT,
  certificationById,
} from "../shared/constants.ts";
import { answersEqual, readinessFor } from "../shared/scoring.ts";
import { RequestError } from "../shared/request-error.ts";
import type {
  Attempt,
  AttemptResult,
  BankImport,
  Question,
  QuestionFeedback,
  SafeQuestion,
  SaveResponseInput,
  StartAttemptInput,
  CertificationId,
  SourcePack,
  LabRun,
  ModuleProgress,
  ProgressItem,
  ObjectiveCoverage,
  ContentSection,
} from "../shared/types.ts";
import { validateQuestion } from "../shared/validation.ts";
import { CONTENT_SECTIONS } from "./content.ts";
import { CLF_CONTENT } from "./clf-content.ts";
import { AIB_CONTENT } from "./aib-content.ts";
import { SAA_CONTENT } from "./saa-content.ts";
import { SAA_COMMUNITY_PACK_ID, SAA_COMMUNITY_QUESTIONS, SAA_C03_COMMUNITY_REPOSITORY, SAA_C03_COMMUNITY_COMMIT } from "./saa-community-questions.ts";
import { PUBLIC_CONTENT } from "./public-content.ts";
import { config } from "./config.ts";
import { GUEST_COOKIE_MAX_AGE_SECONDS } from "./guest-session.ts";
import { CLOUDCERTPREP_COMMIT, cloudCertPrepQuestions } from "./cloudcertprep.ts";
import { SEEDED_QUESTIONS } from "./questions.ts";
import { AIF_V11_QUESTIONS } from "./aif-v11-questions.ts";
import { AIB_QUESTIONS } from "./aib-questions.ts";
import { AIB_COMMUNITY_PACK_ID, AIB_COMMUNITY_QUESTIONS } from "./aib-community-questions.ts";
import { selectQuestions, shuffleChoiceOptions } from "./selection.ts";

interface AttemptRow {
  id: string;
  guest_id: string;
  certification_id: CertificationId;
  mode: "practice" | "simulation";
  status: "active" | "submitted" | "expired";
  question_count: number;
  duration_seconds: number | null;
  started_at: string;
  deadline_at: string | null;
  submitted_at: string | null;
  source_pack_version: string;
}

interface AttemptQuestionRow {
  note?: string | null;
  snapshot_json: string;
  position: number;
  scored: number;
  response_json: string | null;
  confidence: "low" | "medium" | "high" | null;
  flagged: number | null;
  checked: number | null;
}

const DATA_PATH = process.env.AIF_DB_PATH
  ? resolve(process.env.AIF_DB_PATH)
  : resolve(process.cwd(), "data", "aif-study.db");
mkdirSync(dirname(DATA_PATH), { recursive: true });
const db = new DatabaseSync(DATA_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

function createSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS content_sections (
      id TEXT PRIMARY KEY,
      certification_id TEXT NOT NULL DEFAULT 'aif-c01',
      domain_id INTEGER NOT NULL,
      data_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      certification_id TEXT NOT NULL DEFAULT 'aif-c01',
      pack_id TEXT NOT NULL DEFAULT 'built-in-aif-c01',
      domain_id INTEGER NOT NULL,
      objective TEXT NOT NULL,
      type TEXT NOT NULL,
      data_json TEXT NOT NULL,
      source TEXT NOT NULL,
      verified_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS questions_domain_idx ON questions(domain_id);
    CREATE TABLE IF NOT EXISTS attempts (
      id TEXT PRIMARY KEY,
      guest_id TEXT NOT NULL DEFAULT '',
      certification_id TEXT NOT NULL DEFAULT 'aif-c01',
      mode TEXT NOT NULL,
      status TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      duration_seconds INTEGER,
      started_at TEXT NOT NULL,
      deadline_at TEXT,
      submitted_at TEXT,
      source_pack_version TEXT NOT NULL DEFAULT '{}'
    );
    CREATE TABLE IF NOT EXISTS guest_revocations (
      guest_id TEXT PRIMARY KEY,
      expires_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS guest_revocations_expiry_idx ON guest_revocations(expires_at);
    CREATE TABLE IF NOT EXISTS attempt_questions (
      attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL,
      position INTEGER NOT NULL,
      scored INTEGER NOT NULL,
      snapshot_json TEXT NOT NULL,
      PRIMARY KEY(attempt_id, question_id)
    );
    CREATE TABLE IF NOT EXISTS responses (
      attempt_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      response_json TEXT,
      confidence TEXT,
      flagged INTEGER NOT NULL DEFAULT 0,
      checked INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY(attempt_id, question_id),
      FOREIGN KEY(attempt_id, question_id)
        REFERENCES attempt_questions(attempt_id, question_id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS question_notes (
      attempt_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      note TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY(attempt_id, question_id),
      FOREIGN KEY(attempt_id, question_id) REFERENCES attempt_questions(attempt_id, question_id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS source_packs (
      id TEXT PRIMARY KEY,
      certification_id TEXT NOT NULL,
      name TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      repository TEXT,
      commit_sha TEXT,
      license TEXT
    );
    CREATE TABLE IF NOT EXISTS algorithm_progress (
      module_id TEXT PRIMARY KEY,
      completed_json TEXT NOT NULL DEFAULT '[]',
      reflection TEXT NOT NULL DEFAULT '',
      quiz_score INTEGER,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS algorithm_lab_runs (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      lab_id TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS algorithm_lab_runs_module_idx ON algorithm_lab_runs(module_id, created_at DESC);
  `);
  addColumnIfMissing("content_sections", "certification_id", "TEXT NOT NULL DEFAULT 'aif-c01'");
  addColumnIfMissing("questions", "certification_id", "TEXT NOT NULL DEFAULT 'aif-c01'");
  addColumnIfMissing("questions", "pack_id", "TEXT NOT NULL DEFAULT 'built-in-aif-c01'");
  addColumnIfMissing("attempts", "source_pack_version", "TEXT NOT NULL DEFAULT '{}'");
  addColumnIfMissing("attempts", "certification_id", "TEXT NOT NULL DEFAULT 'aif-c01'");
  addColumnIfMissing("attempts", "guest_id", "TEXT NOT NULL DEFAULT ''");
  db.exec("CREATE INDEX IF NOT EXISTS attempts_guest_status_idx ON attempts(guest_id, status, started_at DESC)");
}

function addColumnIfMissing(table: string, column: string, definition: string): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!columns.some((item) => item.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

function seedDatabase(): void {
  const upsertContent = db.prepare(`
    INSERT INTO content_sections (id, certification_id, domain_id, data_json) VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      certification_id = excluded.certification_id, domain_id = excluded.domain_id,
      data_json = excluded.data_json
  `);
  const allContent = [
    ...CONTENT_SECTIONS.map((section) => ({ ...section, certificationId: "aif-c01" as const })),
    ...CLF_CONTENT,
    ...AIB_CONTENT,
    ...SAA_CONTENT,
  ];
  for (const section of allContent) {
    upsertContent.run(section.id, section.certificationId, section.domainId, JSON.stringify(section));
  }
  const questionCount = Number(
    (db.prepare("SELECT COUNT(*) AS count FROM questions").get() as { count: number })
      .count,
  );
  if (questionCount === 0) {
    upsertSourcePack("built-in-aif-c01", "aif-c01", "Built-in AIF-C01", null, null, null);
    insertPackQuestions("built-in-aif-c01", SEEDED_QUESTIONS.map((question) => ({ ...question, certificationId: "aif-c01", packId: "built-in-aif-c01" })));
  } else {
    upsertSourcePack("built-in-aif-c01", "aif-c01", "Built-in AIF-C01", null, null, null);
    db.prepare("UPDATE questions SET certification_id = 'aif-c01', pack_id = 'built-in-aif-c01' WHERE certification_id IS NULL OR pack_id IS NULL").run();
  }
  for (const certificationId of ["aif-c01", "clf-c02"] as const) {
    const packId = `cloudcertprep-${certificationId}`;
    upsertSourcePack(packId, certificationId, `CloudCertPrep ${certificationId.toUpperCase()}`, "https://github.com/nastaso/cloudcertprep", CLOUDCERTPREP_COMMIT, "MIT");
    const count = Number((db.prepare("SELECT COUNT(*) AS count FROM questions WHERE pack_id = ?").get(packId) as { count: number }).count);
    if (count === 0) insertPackQuestions(packId, cloudCertPrepQuestions(certificationId));
  }
  upsertSourcePack(
    "official-aif-c01-v1-1",
    "aif-c01",
    "Official AWS AIF-C01 v1.1 focus pack",
    "https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/aif-01-revisions.html",
    null,
    "Original study material based on official AWS documentation",
  );
  const v11Count = Number((db.prepare("SELECT COUNT(*) AS count FROM questions WHERE pack_id = ?").get("official-aif-c01-v1-1") as { count: number }).count);
  if (v11Count !== AIF_V11_QUESTIONS.length) {
    insertPackQuestions("official-aif-c01-v1-1", AIF_V11_QUESTIONS);
  }
  upsertSourcePack("original-aib-c01-v1", "aib-c01", "Original AIB-C01 business strategy practice", null, null, "Original questions based on the AWS exam guide");
  const localAibCount = Number((db.prepare("SELECT COUNT(*) AS count FROM questions WHERE pack_id = ?").get("original-aib-c01-v1") as { count: number }).count);
  if (localAibCount !== AIB_QUESTIONS.length) insertPackQuestions("original-aib-c01-v1", AIB_QUESTIONS);
  upsertSourcePack(AIB_COMMUNITY_PACK_ID, "aib-c01", "AIB-C01 community question bank by zghanw", AIB_C01_COMMUNITY_REPOSITORY, AIB_C01_COMMUNITY_COMMIT, "MIT, Copyright © 2026 zghanw");
  const communityAibCount = Number((db.prepare("SELECT COUNT(*) AS count FROM questions WHERE pack_id = ?").get(AIB_COMMUNITY_PACK_ID) as { count: number }).count);
  if (communityAibCount !== AIB_COMMUNITY_QUESTIONS.length) insertPackQuestions(AIB_COMMUNITY_PACK_ID, AIB_COMMUNITY_QUESTIONS);
  upsertSourcePack(SAA_COMMUNITY_PACK_ID, "saa-c03", "SAA-C03 community question bank by zghanw", SAA_C03_COMMUNITY_REPOSITORY, SAA_C03_COMMUNITY_COMMIT, "MIT, Copyright © 2026 zghanw");
  const communitySaaCount = Number((db.prepare("SELECT COUNT(*) AS count FROM questions WHERE pack_id = ?").get(SAA_COMMUNITY_PACK_ID) as { count: number }).count);
  if (communitySaaCount !== SAA_COMMUNITY_QUESTIONS.length) insertPackQuestions(SAA_COMMUNITY_PACK_ID, SAA_COMMUNITY_QUESTIONS);
}

function upsertSourcePack(id: string, certificationId: CertificationId, name: string, repository: string | null, commitSha: string | null, license: string | null): void {
  db.prepare(`INSERT INTO source_packs (id, certification_id, name, repository, commit_sha, license)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, repository=excluded.repository, commit_sha=excluded.commit_sha, license=excluded.license`)
    .run(id, certificationId, name, repository, commitSha, license);
}

function insertPackQuestions(packId: string, questions: Question[]): void {
  const insert = db.prepare(`INSERT OR REPLACE INTO questions
    (id, certification_id, pack_id, domain_id, objective, type, data_json, source, verified_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const question of questions) insert.run(question.id, question.certificationId, packId, question.domainId, question.objective, question.type, JSON.stringify(question), question.sources.join(" | "), question.verifiedAt);
}

function parseQuestion(value: string): Question {
  return validateQuestion(JSON.parse(value));
}

function feedbackFor(question: Question, response: Question["correctAnswer"] | null): QuestionFeedback {
  return {
    correct: answersEqual(question, response),
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    distractorExplanations: question.distractorExplanations,
  };
}

function safeQuestion(row: AttemptQuestionRow): SafeQuestion {
  const question = parseQuestion(row.snapshot_json);
  const response = row.response_json
    ? (JSON.parse(row.response_json) as Question["correctAnswer"])
    : null;
  const checked = row.checked === 1;
  const { correctAnswer: _answer, distractorExplanations: _distractors, ...safe } =
    question;
  return {
    ...safe,
    note: row.note ?? "",
    position: row.position,
    response,
    confidence: row.confidence,
    flagged: row.flagged === 1,
    checked,
    feedback: checked ? feedbackFor(question, response) : undefined,
  };
}

export function initializeDatabase(): void {
  createSchema();
  seedDatabase();
}

export function deleteGuestAttempts(guestId: string): void {
  const now = new Date();
  const expires = new Date(now.getTime() + GUEST_COOKIE_MAX_AGE_SECONDS * 1000).toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      INSERT INTO guest_revocations (guest_id, expires_at) VALUES (?, ?)
      ON CONFLICT(guest_id) DO UPDATE SET expires_at = excluded.expires_at
      WHERE guest_revocations.expires_at <= ?
    `).run(guestId, expires, now.toISOString());
    db.prepare("DELETE FROM attempts WHERE guest_id = ?").run(guestId);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function isGuestRevoked(guestId: string): boolean {
  return Boolean(db.prepare("SELECT 1 FROM guest_revocations WHERE guest_id = ? AND expires_at > ?")
    .get(guestId, new Date().toISOString()));
}

export function pruneGuestRevocations(): void {
  db.prepare("DELETE FROM guest_revocations WHERE expires_at <= ?").run(new Date().toISOString());
}

export function deleteInactiveGuestAttempts(now = new Date()): void {
  const cutoff = new Date(now.getTime() - GUEST_COOKIE_MAX_AGE_SECONDS * 1000).toISOString();
  // Only submitted attempts have a visitor-initiated submission timestamp.
  db.prepare(`
    DELETE FROM attempts
    WHERE started_at <= ?
      AND (status != 'submitted' OR submitted_at IS NULL OR submitted_at <= ?)
      AND NOT EXISTS (
        SELECT 1 FROM responses
        WHERE responses.attempt_id = attempts.id AND responses.updated_at > ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM question_notes
        WHERE question_notes.attempt_id = attempts.id AND question_notes.updated_at > ?
      )
  `).run(cutoff, cutoff, cutoff, cutoff);
}

export function listContent(certificationId?: CertificationId): ContentSection[] {
  if (config.mode === "production") return PUBLIC_CONTENT.filter((section) => !certificationId || section.certificationId === certificationId);
  return (
    db
      .prepare(`SELECT data_json FROM content_sections ${certificationId ? "WHERE certification_id = ?" : ""} ORDER BY certification_id, domain_id`)
      .all(...(certificationId ? [certificationId] : [])) as Array<{ data_json: string }>
  ).map((row) => JSON.parse(row.data_json) as ContentSection);
}

export function listQuestions(certificationId?: CertificationId): Question[] {
  return (
    db.prepare(`SELECT q.data_json FROM questions q JOIN source_packs p ON p.id=q.pack_id WHERE p.enabled=1 ${certificationId ? "AND q.certification_id=?" : ""} ORDER BY q.id`).all(...(certificationId ? [certificationId] : [])) as Array<{
      data_json: string;
    }>
  ).map((row) => parseQuestion(row.data_json));
}

export function objectiveCoverage(certificationId: CertificationId): ObjectiveCoverage[] {
  const content = listContent(certificationId);
  const questions = listQuestions(certificationId);
  return AIF_C01_V11_FOCUS_OBJECTIVES
    .filter((objective) => objective.certificationId === certificationId)
    .map((objective) => ({
      ...objective,
      learnSections: content.reduce((count, section) => {
        const broadObjective = objective.objective.slice(0, 3);
        return count + section.theory.filter((theory) =>
          theory.objective === objective.objective || theory.objective === broadObjective,
        ).length;
      }, 0),
      questionCount: questions.filter((question) => question.objective === objective.objective).length,
    }));
}

export function bankStats(certificationId: CertificationId = "aif-c01") {
  const rows = db
    .prepare("SELECT q.domain_id, COUNT(*) AS count FROM questions q JOIN source_packs p ON p.id=q.pack_id WHERE q.certification_id=? AND p.enabled=1 GROUP BY q.domain_id")
    .all(certificationId) as Array<{ domain_id: number; count: number }>;
  const domains = certificationById(certificationId).domains;
  return {
    total: rows.reduce((sum, row) => sum + Number(row.count), 0),
    certificationId,
    domains: domains.map((domain) => ({
      domainId: domain.id,
      count: Number(rows.find((row) => row.domain_id === domain.id)?.count ?? 0),
    })),
  };
}

export function replaceQuestionBank(bank: BankImport): void {
  const insert = db.prepare(`
    INSERT INTO questions
      (id, certification_id, pack_id, domain_id, objective, type, data_json, source, verified_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM questions WHERE pack_id = 'built-in-aif-c01'").run();
    for (const question of bank.questions) {
      insert.run(
        question.id,
        question.certificationId,
        "built-in-aif-c01",
        question.domainId,
        question.objective,
        question.type,
        JSON.stringify(question),
        question.sources.join(" | "),
        question.verifiedAt,
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function listSourcePacks(): SourcePack[] {
  const rows = db.prepare(`SELECT p.*, COUNT(q.id) AS question_count FROM source_packs p LEFT JOIN questions q ON q.pack_id=p.id GROUP BY p.id ORDER BY p.certification_id,p.id`).all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({ id: String(row.id), certificationId: row.certification_id as CertificationId, name: String(row.name), enabled: row.enabled === 1, questionCount: Number(row.question_count), repository: row.repository ? String(row.repository) : undefined, commitSha: row.commit_sha ? String(row.commit_sha) : undefined, license: row.license ? String(row.license) : undefined }));
}

export function setSourcePackEnabled(id: string, enabled: boolean): void {
  const result = db.prepare("UPDATE source_packs SET enabled=? WHERE id=?").run(enabled ? 1 : 0, id);
  if (result.changes === 0) throw new Error("Source pack not found");
}

function usedSimulationQuestionIds(certificationId: CertificationId, guestId: string): Set<string> {
  const rows = db
    .prepare(`
      SELECT DISTINCT aq.question_id
      FROM attempt_questions aq
      JOIN attempts a ON a.id = aq.attempt_id
      WHERE a.mode = 'simulation' AND a.certification_id=? AND a.guest_id=? AND a.status IN ('submitted', 'expired')
    `)
    .all(certificationId, guestId) as Array<{ question_id: string }>;
  return new Set(rows.map((row) => row.question_id));
}

export function createAttempt(input: StartAttemptInput, guestId: string): Attempt {
  const certificationId = input.certificationId ?? "aif-c01";
  const normalizedInput = { ...input, certificationId };
  const selection = selectQuestions(
    listQuestions(),
    normalizedInput,
    input.mode === "simulation" ? usedSimulationQuestionIds(certificationId, guestId) : new Set(),
  );
  const id = crypto.randomUUID();
  const now = new Date();
  const deadline =
    selection.durationSeconds === null
      ? null
      : new Date(now.getTime() + selection.durationSeconds * 1000);
  const sourcePackVersion = JSON.stringify(Object.fromEntries(
    (db.prepare("SELECT id, commit_sha FROM source_packs WHERE certification_id=? AND enabled=1 ORDER BY id").all(certificationId) as Array<{ id: string; commit_sha: string | null }>)
      .map((pack) => [pack.id, pack.commit_sha ?? "local"]),
  ));
  db.exec("BEGIN IMMEDIATE");
  try {
    if (isGuestRevoked(guestId)) throw new RequestError("Guest history was cleared. Please try again.", 409);
    db.prepare(`
      INSERT INTO attempts
        (id, guest_id, certification_id, mode, status, question_count, duration_seconds, started_at, deadline_at, source_pack_version)
      VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)
    `).run(
      id,
      guestId,
      certificationId,
      input.mode,
      selection.selected.length,
      selection.durationSeconds,
      now.toISOString(),
      deadline?.toISOString() ?? null,
      sourcePackVersion,
    );
    const insertQuestion = db.prepare(`
      INSERT INTO attempt_questions
        (attempt_id, question_id, position, scored, snapshot_json)
      VALUES (?, ?, ?, ?, ?)
    `);
    selection.selected.forEach((item, index) =>
      insertQuestion.run(
        id,
        item.question.id,
        index + 1,
        item.scored ? 1 : 0,
        JSON.stringify(shuffleChoiceOptions(item.question)),
      ),
    );
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return getAttempt(id, guestId);
}

function expireIfNeeded(row: AttemptRow): AttemptRow {
  if (
    row.status === "active" &&
    row.deadline_at &&
    Date.parse(row.deadline_at) <= Date.now()
  ) {
    db.prepare(
      "UPDATE attempts SET status = 'expired', submitted_at = ? WHERE id = ?",
    ).run(new Date().toISOString(), row.id);
    return { ...row, status: "expired", submitted_at: new Date().toISOString() };
  }
  return row;
}

export function getAttempt(id: string, guestId: string): Attempt {
  const found = db.prepare("SELECT * FROM attempts WHERE id = ? AND guest_id = ?").get(id, guestId) as
    | AttemptRow
    | undefined;
  if (!found) throw new RequestError("Attempt not found", 404);
  const row = expireIfNeeded(found);
  const questions = (
    db
      .prepare(`
        SELECT aq.snapshot_json, aq.position, aq.scored,
               r.response_json, r.confidence, r.flagged, r.checked, n.note
        FROM attempt_questions aq
        LEFT JOIN responses r
          ON r.attempt_id = aq.attempt_id AND r.question_id = aq.question_id
        LEFT JOIN question_notes n
          ON n.attempt_id = aq.attempt_id AND n.question_id = aq.question_id
        WHERE aq.attempt_id = ?
        ORDER BY aq.position
      `)
      .all(id) as unknown as AttemptQuestionRow[]
  ).map(safeQuestion);
  return {
    id: row.id,
    certificationId: row.certification_id,
    mode: row.mode,
    status: row.status,
    questionCount: row.question_count,
    durationSeconds: row.duration_seconds,
    startedAt: row.started_at,
    deadlineAt: row.deadline_at,
    submittedAt: row.submitted_at,
    questions,
  };
}

export function saveQuestionNote(attemptId: string, questionId: string, note: string, guestId: string): void {
  if (typeof note !== "string" || note.length > 5000) throw new RequestError("Note must be text of at most 5000 characters");
  const attempt = getAttempt(attemptId, guestId);
  if (attempt.status === "submitted") throw new RequestError("Attempt is no longer active");
  if (!attempt.questions.some((question) => question.id === questionId)) throw new RequestError("Question is not part of this attempt");
  db.prepare(`INSERT INTO question_notes (attempt_id, question_id, note, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(attempt_id, question_id) DO UPDATE SET note = excluded.note, updated_at = excluded.updated_at`).run(attemptId, questionId, note, new Date().toISOString());
}

export function activeAttempt(guestId: string): Attempt | null {
  const row = db
    .prepare("SELECT id FROM attempts WHERE guest_id = ? AND status = 'active' ORDER BY started_at DESC LIMIT 1")
    .get(guestId) as { id: string } | undefined;
  return row ? getAttempt(row.id, guestId) : null;
}

export function saveResponse(attemptId: string, input: SaveResponseInput, guestId: string): Attempt {
  const attempt = getAttempt(attemptId, guestId);
  if (attempt.status !== "active") throw new RequestError("Attempt is no longer active");
  if (!attempt.questions.some((question) => question.id === input.questionId)) {
    throw new RequestError("Question is not part of this attempt");
  }
  db.prepare(`
    INSERT INTO responses
      (attempt_id, question_id, response_json, confidence, flagged, checked, updated_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
    ON CONFLICT(attempt_id, question_id) DO UPDATE SET
      response_json = excluded.response_json,
      confidence = excluded.confidence,
      flagged = excluded.flagged,
      checked = 0,
      updated_at = excluded.updated_at
  `).run(
    attemptId,
    input.questionId,
    input.response === null ? null : JSON.stringify(input.response),
    input.confidence ?? null,
    input.flagged ? 1 : 0,
    new Date().toISOString(),
  );
  return getAttempt(attemptId, guestId);
}

export function checkPracticeAnswer(attemptId: string, questionId: string, guestId: string): Attempt {
  const attempt = getAttempt(attemptId, guestId);
  if (attempt.status !== "active" || attempt.mode !== "practice") {
    throw new RequestError("Immediate feedback is only available in active practice");
  }
  const question = attempt.questions.find((item) => item.id === questionId);
  if (!question?.response) throw new RequestError("Answer the question before checking");
  db.prepare(
    "UPDATE responses SET checked = 1, updated_at = ? WHERE attempt_id = ? AND question_id = ?",
  ).run(new Date().toISOString(), attemptId, questionId);
  return getAttempt(attemptId, guestId);
}

export function submitAttempt(id: string, guestId: string): AttemptResult {
  const attempt = getAttempt(id, guestId);
  if (attempt.status === "active") {
    db.prepare(
      "UPDATE attempts SET status = 'submitted', submitted_at = ? WHERE id = ?",
    ).run(new Date().toISOString(), id);
  }
  return getResult(id, guestId);
}

export function getResult(id: string, guestId: string): AttemptResult {
  const attempt = getAttempt(id, guestId);
  if (attempt.status === "active") throw new RequestError("Submit the attempt first");
  const rows = db
    .prepare(`
      SELECT aq.snapshot_json, aq.position, aq.scored,
             r.response_json, r.confidence, r.flagged, r.checked, n.note
      FROM attempt_questions aq
      LEFT JOIN responses r
        ON r.attempt_id = aq.attempt_id AND r.question_id = aq.question_id
      LEFT JOIN question_notes n
        ON n.attempt_id = aq.attempt_id AND n.question_id = aq.question_id
      WHERE aq.attempt_id = ?
      ORDER BY aq.position
    `)
    .all(id) as unknown as AttemptQuestionRow[];
  const scoredRows = rows.filter((row) => row.scored === 1);
  const detailed = rows.map((row) => {
    const question = parseQuestion(row.snapshot_json);
    const response = row.response_json
      ? (JSON.parse(row.response_json) as Question["correctAnswer"])
      : null;
    return {
      ...safeQuestion(row),
      feedback: feedbackFor(question, response),
      scored: row.scored === 1,
    };
  });
  const score = detailed.filter((item) => item.scored && item.feedback.correct).length;
  const percentage = Math.round((score / scoredRows.length) * 100);
  const certification = certificationById(attempt.certificationId);
  const domainScores = certification.domains.map((domain) => {
    const domainItems = detailed.filter(
      (item) => item.scored && item.domainId === domain.id,
    );
    const correct = domainItems.filter((item) => item.feedback.correct).length;
    return {
      domainId: domain.id,
      correct,
      total: domainItems.length,
      percentage:
        domainItems.length === 0 ? 0 : Math.round((correct / domainItems.length) * 100),
    };
  }).filter((domain) => domain.total > 0);
  const recommendations = domainScores
    .filter((domain) => domain.percentage < READINESS_PERCENT)
    .sort((left, right) => left.percentage - right.percentage)
    .slice(0, 3)
    .map((domain) => {
      const title = certification.domains.find((item) => item.id === domain.domainId)?.title;
      return `Review ${title ?? "this study topic"}`;
    });
  const started = Date.parse(attempt.startedAt);
  const ended = Date.parse(attempt.submittedAt ?? new Date().toISOString());
  return {
    attemptId: id,
    certificationId: attempt.certificationId,
    mode: attempt.mode,
    score,
    scoredTotal: scoredRows.length,
    percentage,
    unanswered: detailed.filter((item) => item.response === null).length,
    elapsedSeconds: Math.max(0, Math.round((ended - started) / 1000)),
    readiness: readinessFor(percentage),
    domainScores,
    recommendations:
      recommendations.length > 0
        ? recommendations
        : ["Maintain mixed retrieval practice across all domains"],
    questions: detailed,
  };
}

export function recentResults(guestId: string): AttemptResult[] {
  const rows = db
    .prepare(`
      SELECT id FROM attempts
      WHERE guest_id = ? AND status IN ('submitted', 'expired')
      ORDER BY submitted_at DESC LIMIT 8
    `)
    .all(guestId) as Array<{ id: string }>;
  return rows.map((row) => getResult(row.id, guestId));
}

export function listAlgorithmProgress(): ModuleProgress[] {
  const rows = db.prepare("SELECT * FROM algorithm_progress ORDER BY module_id").all() as Array<{ module_id:string; completed_json:string; reflection:string; quiz_score:number|null; updated_at:string }>;
  return rows.map((row) => ({ moduleId:row.module_id, completed:JSON.parse(row.completed_json) as ProgressItem[], reflection:row.reflection, quizScore:row.quiz_score, updatedAt:row.updated_at }));
}

export function saveAlgorithmProgress(input: { moduleId:string; completed:ProgressItem[]; reflection:string; quizScore:number|null }): ModuleProgress {
  const updatedAt = new Date().toISOString();
  db.prepare(`INSERT INTO algorithm_progress (module_id,completed_json,reflection,quiz_score,updated_at)
    VALUES (?,?,?,?,?) ON CONFLICT(module_id) DO UPDATE SET completed_json=excluded.completed_json,reflection=excluded.reflection,quiz_score=excluded.quiz_score,updated_at=excluded.updated_at`)
    .run(input.moduleId, JSON.stringify(input.completed), input.reflection, input.quizScore, updatedAt);
  return { ...input, updatedAt };
}

export function saveLabRun(run: LabRun): void {
  db.prepare("INSERT INTO algorithm_lab_runs (id,module_id,lab_id,data_json,created_at) VALUES (?,?,?,?,?)")
    .run(run.id, run.moduleId, run.labId, JSON.stringify(run), run.createdAt);
}

export function recentLabRuns(limit = 24): LabRun[] {
  const rows = db.prepare("SELECT data_json FROM algorithm_lab_runs ORDER BY created_at DESC LIMIT ?").all(limit) as Array<{data_json:string}>;
  return rows.map((row) => JSON.parse(row.data_json) as LabRun);
}
