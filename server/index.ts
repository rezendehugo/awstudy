import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  activeAttempt,
  bankStats,
  checkPracticeAnswer,
  createAttempt,
  deleteGuestAttempts,
  deleteInactiveGuestAttempts,
  getAttempt,
  getResult,
  initializeDatabase,
  isGuestRevoked,
  listContent,
  pruneGuestRevocations,
  recentResults,
  saveQuestionNote,
  saveResponse,
  submitAttempt,
} from "./database.ts";
import {
  validateSaveResponse,
  validateStartAttempt,
} from "../shared/validation.ts";
import { CERTIFICATIONS } from "../shared/constants.ts";
import { RequestError } from "../shared/request-error.ts";
import { learnerCertifications, learnerContent, learnerPresentation } from "./learner-bootstrap.ts";
import { assertProductionConfig, config } from "./config.ts";
import { applySecurityHeaders, enforceOrigin, enforceRateLimit } from "./security.ts";
import { existingGuestId, expireGuestCookie, guestSession } from "./guest-session.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST ?? "127.0.0.1";
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const MAX_BODY_BYTES = config.profile === "core" ? 1_000_000 : 5_000_000;
const API_ERROR = "Unexpected server error";

function sendJson(res: ServerResponse, status: number, value: unknown, session?: ReturnType<typeof guestSession>): void {
  const body = JSON.stringify(value);
  // A stale response could overwrite or clear a new cookie issued after deletion.
  if (session && status < 500 && !isGuestRevoked(session.id)) {
    session.renewCookie(res);
  }
  applySecurityHeaders(res, true);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(body);
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk); size += buffer.length;
    if (size > MAX_BODY_BYTES) throw new RequestError("Request body is too large");
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const body = await readBody(req);
  if (body.length === 0) return {};
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    throw new RequestError("Request body must be valid JSON");
  }
}

function attemptRoute(pathname: string): {
  id: string;
  action: "get" | "response" | "note" | "check" | "submit" | "result";
} | null {
  const match = pathname.match(
    /^\/api\/attempts\/([^/]+)(?:\/(response|note|check|submit|result))?$/,
  );
  if (!match?.[1]) return null;
  let id: string;
  try {
    id = decodeURIComponent(match[1]);
  } catch {
    throw new RequestError("Invalid attempt ID");
  }
  return {
    id,
    action: (match[2] as "response" | "note" | "check" | "submit" | "result" | undefined) ?? "get",
  };
}

async function handleApi(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<boolean> {
  const url = URL.parse(req.url ?? "/", "http://localhost");
  if (!url) {
    sendJson(res, 400, { error: "Invalid request URL" });
    return true;
  }
  if ((req.method === "GET" || req.method === "HEAD") && url.pathname === "/health") {
    sendJson(res, 200, { status: "ok" });
    return true;
  }
  if (!url.pathname.startsWith("/api/")) return false;
  let session: ReturnType<typeof guestSession> | undefined;
  const respond = (status: number, value: unknown) => sendJson(res, status, value, session);
  try {
    enforceOrigin(req);
    enforceRateLimit(req, "api", 240, 60_000);
    if (req.method === "DELETE" && url.pathname === "/api/guest-data") {
      const visitor = existingGuestId(req);
      if (visitor) deleteGuestAttempts(visitor);
      expireGuestCookie(res);
      sendJson(res, 200, { ok: true });
      return true;
    }
    session = guestSession(req);
    const visitor = session.id;
    if (req.method === "GET" && url.pathname === "/api/bootstrap") {
      respond(200, learnerPresentation({
        certifications: learnerCertifications(CERTIFICATIONS),
        content: learnerContent(listContent()),
        banks: Object.fromEntries(CERTIFICATIONS.map((certification) => [certification.id, bankStats(certification.id)])),
        activeAttempt: activeAttempt(visitor),
        recentResults: recentResults(visitor),
      }));
      return true;
    }
    if (req.method === "GET" && url.pathname === "/api/learn") {
      const rawCertificationId = url.searchParams.get("certificationId");
      const certificationId = CERTIFICATIONS.find((item) => item.id === rawCertificationId)?.id;
      if (rawCertificationId && !certificationId) throw new RequestError("Unsupported certification");
      respond(200, listContent(certificationId));
      return true;
    }
    if (req.method === "POST" && url.pathname === "/api/attempts") {
      respond(201, createAttempt(validateStartAttempt(await readJson(req)), visitor));
      return true;
    }
    const route = attemptRoute(url.pathname);
    if (route) {
      if (req.method === "PUT" && route.action === "note") {
        const body = await readJson(req);
        if (typeof body !== "object" || body === null || !("questionId" in body) || typeof body.questionId !== "string" || !("note" in body) || typeof body.note !== "string") throw new RequestError("Question ID and note are required");
        saveQuestionNote(route.id, body.questionId, body.note, visitor);
        respond(200, { ok: true });
        return true;
      }
      if (req.method === "GET" && route.action === "get") {
        respond(200, getAttempt(route.id, visitor));
        return true;
      }
      if (req.method === "PUT" && route.action === "response") {
        respond(
          200,
          saveResponse(route.id, validateSaveResponse(await readJson(req)), visitor),
        );
        return true;
      }
      if (req.method === "POST" && route.action === "check") {
        const body = await readJson(req);
        const questionId =
          typeof body === "object" &&
          body !== null &&
          "questionId" in body &&
          typeof body.questionId === "string"
            ? body.questionId
            : "";
        if (!questionId) throw new RequestError("questionId is required");
        respond(200, checkPracticeAnswer(route.id, questionId, visitor));
        return true;
      }
      if (req.method === "POST" && route.action === "submit") {
        respond(200, submitAttempt(route.id, visitor));
        return true;
      }
      if (req.method === "GET" && route.action === "result") {
        respond(200, getResult(route.id, visitor));
        return true;
      }
    }
    respond(404, { error: "API route not found" });
    return true;
  } catch (error) {
    try {
      if (error instanceof RequestError) respond(error.status, { error: error.message });
      else respond(500, { error: API_ERROR });
    } catch {
      // If the revocation lookup failed, reply without issuing or renewing a token.
      sendJson(res, 500, { error: API_ERROR });
    }
    return true;
  }
}

const MIME_TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

function serveProduction(req: IncomingMessage, res: ServerResponse): void {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  const relative = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  let path = join(ROOT, "dist", relative === "/" ? "index.html" : relative);
  if (!existsSync(path) || statSync(path).isDirectory()) {
    path = join(ROOT, "dist", "index.html");
  }
  applySecurityHeaders(res);
  res.writeHead(200, {
    "content-type": MIME_TYPES[extname(path)] ?? "application/octet-stream",
    "x-content-type-options": "nosniff",
  });
  createReadStream(path).pipe(res);
}

assertProductionConfig();
initializeDatabase();
function maintainGuestData(): void {
  pruneGuestRevocations();
  if (config.mode === "production") deleteInactiveGuestAttempts();
}
maintainGuestData();
setInterval(() => {
  try {
    maintainGuestData();
  } catch {
    console.error("Guest history retention cleanup failed");
  }
}, 60 * 60 * 1000).unref();

const vite = IS_PRODUCTION
  ? null
  : await (
      await import("vite")
    ).createServer({
      root: ROOT,
      server: { middlewareMode: true },
      appType: "spa",
    });

const server = createServer(async (req, res) => {
  if (await handleApi(req, res)) return;
  if (vite) {
    vite.middlewares(req, res);
    return;
  }
  serveProduction(req, res);
});

// The readiness endpoint becomes reachable only after startup initialization.
server.listen(PORT, HOST, () => {
  console.log(`AWS Certification Study Lab: http://${HOST}:${PORT}`);
});
