#!/usr/bin/env node
import { spawn } from "node:child_process";

const profile = process.env.APP_PROFILE ?? "core";
const child = spawn(process.execPath, ["--experimental-strip-types", "server/index.ts"], {
  env: { ...process.env, APP_PROFILE: profile, NODE_ENV: "production" },
  stdio: ["ignore", "pipe", "pipe"],
});
const started = Date.now();
let output = "";
child.stdout.on("data", (chunk) => { output += String(chunk); });
child.stderr.on("data", (chunk) => { output += String(chunk); });
const timer = setTimeout(() => {
  console.log(JSON.stringify({ profile, startupMs: Date.now() - started, output: output.slice(-2000) }));
  child.kill("SIGTERM");
}, 3000);
child.on("exit", () => clearTimeout(timer));
