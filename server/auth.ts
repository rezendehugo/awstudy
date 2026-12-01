import { createClient, type User } from "@supabase/supabase-js";
import type { IncomingMessage } from "node:http";
import { config } from "./config.ts";

export type AppRole = "student" | "support" | "admin";
export interface AuthenticatedUser { id: string; email: string | null; role: AppRole; user: User }

export async function authenticate(req: IncomingMessage): Promise<AuthenticatedUser> {
  if (!config.supabaseUrl || !config.supabaseAnonKey) throw new Error("Authentication is unavailable");
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) throw new Error("Authentication required");
  const client = createClient(config.supabaseUrl, config.supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(authorization.slice(7));
  if (error || !data.user) throw new Error("Authentication required");
  const role = data.user.app_metadata.role;
  return { id: data.user.id, email: data.user.email ?? null, role: role === "admin" || role === "support" ? role : "student", user: data.user };
}

export async function requireAdmin(req: IncomingMessage): Promise<AuthenticatedUser> {
  const user = await authenticate(req);
  if (user.role !== "admin") throw new Error("Administrator access required");
  return user;
}
