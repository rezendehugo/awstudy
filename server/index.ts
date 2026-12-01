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
  listContent,
  recentResults,
  saveResponse,
  submitAttempt,
} from "./database.ts";
import {
  validateSaveResponse,
  validateStartAttempt,
} from "../shared/validation.ts";
import { CERTIFICATIONS } from "../shared/constants.ts";
import { learnerCertifications, learnerContent, learnerPresentation } from "./learner-bootstrap.ts";
import { assertProductionConfig, config } from "./config.ts";
import { applySecurityHeaders, enforceOrigin, enforceRateLimit } from "./security.ts";
import { existingGuestId, expireGuestCookie, guestId } from "./guest-session.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST ?? "127.0.0.1";
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const MAX_BODY_BYTES = config.profile === "core" ? 1_000_000 : 5_000_000;

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  applySecurityHeaders(res, true);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(JSON.stringify(value));
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk); size += buffer.length;
    if (size > MAX_BODY_BYTES) throw new Error("Request body is too large");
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
    throw new Error("Request body must be valid JSON");
  }
}

function attemptRoute(pathname: string): {
  id: string;
  action: "get" | "response" | "check" | "submit" | "result";
} | null {
  const match = pathname.match(
    /^\/api\/attempts\/([^/]+)(?:\/(response|check|submit|result))?$/,
  );
  if (!match?.[1]) return null;
  return {
    id: decodeURIComponent(match[1]),
    action: (match[2] as "response" | "check" | "submit" | "result" | undefined) ?? "get",
  };
}

async function handleApi(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<boolean> {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  if (req.method === "GET" && url.pathname === "/health") {
    sendJson(res, 200, { status: "ok" });
    return true;
  }
  if (!url.pathname.startsWith("/api/")) return false;
  try {
    enforceOrigin(req);
    enforceRateLimit(req, "api", 240, 60_000);
    if (req.method === "DELETE" && url.pathname === "/api/guest-data") {
      try {
        const visitor = existingGuestId(req);
        if (visitor) deleteGuestAttempts(visitor);
      } catch {
        sendJson(res, 500, { error: "Could not clear guest study history" });
        return true;
      }
      expireGuestCookie(res);
      sendJson(res, 200, { ok: true });
      return true;
    }
    const visitor = guestId(req, res);
    if (req.method === "GET" && url.pathname === "/api/bootstrap") {
      sendJson(res, 200, learnerPresentation({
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
      if (rawCertificationId && !certificationId) throw new Error("Unsupported certification");
      sendJson(res, 200, listContent(certificationId));
      return true;
    }
    if (req.method === "POST" && url.pathname === "/api/attempts") {
      sendJson(res, 201, createAttempt(validateStartAttempt(await readJson(req)), visitor));
      return true;
    }
    const route = attemptRoute(url.pathname);
    if (route) {
      if (req.method === "GET" && route.action === "get") {
        sendJson(res, 200, getAttempt(route.id, visitor));
        return true;
      }
      if (req.method === "PUT" && route.action === "response") {
        sendJson(
          res,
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
        if (!questionId) throw new Error("questionId is required");
        sendJson(res, 200, checkPracticeAnswer(route.id, questionId, visitor));
        return true;
      }
      if (req.method === "POST" && route.action === "submit") {
        sendJson(res, 200, submitAttempt(route.id, visitor));
        return true;
      }
      if (req.method === "GET" && route.action === "result") {
        sendJson(res, 200, getResult(route.id, visitor));
        return true;
      }
    }
    sendJson(res, 404, { error: "API route not found" });
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    const status = message.includes("not found") ? 404 : message === "Authentication required" ? 401 : message.includes("Administrator access") ? 403 : message.startsWith("Too many") ? 429 : 400;
    sendJson(res, status, { error: message });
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
if (config.mode === "production") {
  deleteInactiveGuestAttempts();
  setInterval(() => {
    try {
      deleteInactiveGuestAttempts();
    } catch {
      console.error("Guest history retention cleanup failed");
    }
  }, 60 * 60 * 1000).unref();
}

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

server.listen(PORT, HOST, () => {
  console.log(`AWS Certification Study Lab: http://${HOST}:${PORT}`);
});
