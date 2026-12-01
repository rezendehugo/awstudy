import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { applySecurityHeaders, enforceOrigin, enforceRateLimit } from "../server/security.ts";
import { guestId } from "../server/guest-session.ts";

test("production migration enables ownership and row-level security", () => {
  const sql = readFileSync(resolve("supabase/migrations/202608030001_production_foundation.sql"), "utf8");
  for (const table of ["profiles", "subscriptions", "attempts", "attempt_questions", "responses", "progress", "audit_events"]) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, "i"));
  }
  assert.match(sql, /attempts_owner_all/);
  assert.match(sql, /user_id = auth\.uid\(\)/);
  assert.match(sql, /revoke all on public\.questions/);
});

test("security headers deny framing and restrict browser capabilities", () => {
  const headers = new Map<string, string>();
  const response = { setHeader: (name: string, value: string) => headers.set(name, value) };
  applySecurityHeaders(response as never, true);
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.match(headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  assert.equal(headers.get("cache-control"), "private, no-store");
});

test("rate limiter rejects requests beyond a bounded window", () => {
  const request = { socket: { remoteAddress: "test-production-client" } };
  enforceRateLimit(request as never, "test", 1, 60_000);
  assert.throws(() => enforceRateLimit(request as never, "test", 1, 60_000), /Too many requests/);
});

test("guest sessions are secure and origin checks protect mutations", () => {
  const headers = new Map<string, string>();
  const id = guestId({ headers: {} } as never, { setHeader: (name: string, value: string) => headers.set(name, value) } as never);
  assert.ok(id.length > 30);
  assert.match(headers.get("set-cookie") ?? "", /HttpOnly; Secure; SameSite=Lax/);
  assert.throws(() => enforceOrigin({ method: "POST", headers: { origin: "https://untrusted.example" } } as never), /origin is not allowed/i);
});
