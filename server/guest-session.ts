import { createHash, randomBytes } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

const COOKIE_NAME = "cloud_cert_lab_guest";
export const GUEST_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;
const COOKIE_ATTRIBUTES = "Path=/; HttpOnly; Secure; SameSite=Lax";

function readCookie(req: IncomingMessage): string | undefined {
  const value = req.headers.cookie;
  if (!value) return undefined;
  const token = value.split(";").map((item) => item.trim()).find((item) => item.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
  return token && /^[A-Za-z0-9_-]{32,}$/.test(token) ? token : undefined;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

export function existingGuestId(req: IncomingMessage): string | undefined {
  const token = readCookie(req);
  return token ? hashToken(token) : undefined;
}

export function expireGuestCookie(res: ServerResponse): void {
  res.setHeader("set-cookie", `${COOKIE_NAME}=; Max-Age=0; ${COOKIE_ATTRIBUTES}`);
}

export function guestSession(req: IncomingMessage) {
  const token = readCookie(req) ?? randomBytes(32).toString("base64url");
  return {
    id: hashToken(token),
    renewCookie(res: ServerResponse) {
      res.setHeader("set-cookie", `${COOKIE_NAME}=${token}; Max-Age=${GUEST_COOKIE_MAX_AGE_SECONDS}; ${COOKIE_ATTRIBUTES}`);
    },
  };
}
