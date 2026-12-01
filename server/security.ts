import type { IncomingMessage, ServerResponse } from "node:http";
import { config } from "./config.ts";
import { RequestError } from "../shared/request-error.ts";

const windows = new Map<string, { count: number; resetAt: number }>();

export function applySecurityHeaders(res: ServerResponse, privateResponse = false): void {
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("x-frame-options", "DENY");
  res.setHeader("referrer-policy", "strict-origin-when-cross-origin");
  res.setHeader("permissions-policy", "camera=(), microphone=(), geolocation=(), payment=(self)");
  res.setHeader("content-security-policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://*.supabase.co https://api.stripe.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://checkout.stripe.com");
  if (config.mode === "production") res.setHeader("strict-transport-security", "max-age=31536000; includeSubDomains");
  if (privateResponse) res.setHeader("cache-control", "private, no-store");
}

export function enforceOrigin(req: IncomingMessage): void {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.origin;
  if (origin !== config.appOrigin) throw new RequestError("Request origin is not allowed");
}

export function enforceRateLimit(req: IncomingMessage, bucket: string, limit: number, windowMs: number): void {
  const remote = req.socket.remoteAddress ?? "unknown";
  const forwarded = req.headers?.["x-forwarded-for"];
  const trustedProxy = remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1";
  const client = trustedProxy && typeof forwarded === "string" ? forwarded.split(",")[0]?.trim() || remote : remote;
  const key = `${bucket}:${client}`;
  const now = Date.now();
  const state = windows.get(key);
  if (!state || state.resetAt <= now) { windows.set(key, { count: 1, resetAt: now + windowMs }); return; }
  state.count += 1;
  if (state.count > limit) throw new RequestError("Too many requests; try again later", 429);
}
