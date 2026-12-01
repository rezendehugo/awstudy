import { createHash, randomBytes } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

const COOKIE_NAME = "cloud_cert_lab_guest";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

function readCookie(req: IncomingMessage): string | undefined {
  const value = req.headers.cookie;
  if (!value) return undefined;
  return value.split(";").map((item) => item.trim()).find((item) => item.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
}

export function guestId(req: IncomingMessage, res: ServerResponse): string {
  const existing = readCookie(req);
  const token = existing && /^[A-Za-z0-9_-]{32,}$/.test(existing) ? existing : randomBytes(32).toString("base64url");
  if (!existing) {
    res.setHeader("set-cookie", `${COOKIE_NAME}=${token}; Max-Age=${MAX_AGE_SECONDS}; Path=/; HttpOnly; Secure; SameSite=Lax`);
  }
  return createHash("sha256").update(token).digest("base64url");
}
