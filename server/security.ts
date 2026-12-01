import type { IncomingMessage, ServerResponse } from "node:http";
import { isIP } from "node:net";
import { config } from "./config.ts";
import { RequestError } from "../shared/request-error.ts";

const MAX_RATE_LIMIT_WINDOWS = 4096;
const windows = new Map<string, { count: number; resetAt: number }>();
let nextWindowExpiry = Infinity;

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
  // The immediate proxy can replace the header or append its observed peer.
  const proxyClient = trustedProxy && typeof forwarded === "string"
    ? forwarded.slice(forwarded.lastIndexOf(",") + 1).trim()
    : "";
  const client = isIP(proxyClient) ? proxyClient : remote;
  const key = `${bucket}:${client}`;
  const now = Date.now();
  if (now >= nextWindowExpiry) {
    nextWindowExpiry = Infinity;
    for (const [windowKey, window] of windows) {
      if (window.resetAt <= now) windows.delete(windowKey);
      else nextWindowExpiry = Math.min(nextWindowExpiry, window.resetAt);
    }
  }

  const state = windows.get(key);
  if (state) {
    if (state.count >= limit) throw new RequestError("Too many requests; try again later", 429);
    state.count += 1;
    // Prioritize windows for clients that are still making allowed requests.
    windows.delete(key);
    windows.set(key, state);
    return;
  }
  if (windows.size === MAX_RATE_LIMIT_WINDOWS) {
    const leastRecentlyUsed = windows.keys().next().value;
    if (leastRecentlyUsed !== undefined) windows.delete(leastRecentlyUsed);
  }
  const resetAt = now + windowMs;
  windows.set(key, { count: 1, resetAt });
  nextWindowExpiry = Math.min(nextWindowExpiry, resetAt);
}
