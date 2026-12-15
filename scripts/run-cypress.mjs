import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { cypressArtifactEnvironment } from "./cypress-artifacts.mjs";

const databaseDirectory = await mkdtemp(join(tmpdir(), "cloud-certification-lab-cypress-"));
const databasePath = join(databaseDirectory, "study.db");
const probe = createServer();
await new Promise((resolve, reject) => { probe.once("error", reject); probe.listen(0, "127.0.0.1", resolve); });
const address = probe.address();
if (!address || typeof address === "string") throw new Error("Could not reserve a local test port");
const port = String(address.port);
await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));
const server = spawn(process.execPath, ["--experimental-strip-types", "server/index.ts"], {
  env: { ...process.env, AIF_DB_PATH: databasePath, NODE_ENV: "production", APP_MODE: "local", APP_ORIGIN: `http://127.0.0.1:${port}`, HOST: "127.0.0.1", PORT: port },
  stdio: ["ignore", "pipe", "inherit"],
});

const ready = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("Cypress server did not start within 15 seconds")), 15_000);
  let output = "";
  server.once("error", (error) => { clearTimeout(timer); reject(error); });
  server.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Cypress server exited before readiness (${code})`)); });
  server.stdout.on("data", (chunk) => {
    process.stdout.write(chunk);
    output += String(chunk);
    if (output.includes(`AWS Certification Study Lab: http://127.0.0.1:${port}`)) { clearTimeout(timer); resolve(); }
  });
});

try {
  await ready;
  const cypressCli = fileURLToPath(new URL("./bin/cypress", import.meta.resolve("cypress/package.json")));
  const cypress = spawn(process.execPath, [cypressCli, "run", "--browser", "electron", ...process.argv.slice(2)], {
    env: { ...process.env, ...cypressArtifactEnvironment(databaseDirectory, process.env), CYPRESS_BASE_URL: `http://127.0.0.1:${port}` },
    stdio: "inherit",
  });
  const exitCode = await new Promise((resolve) => cypress.on("exit", (code) => resolve(code ?? 1)));
  process.exitCode = exitCode;
} finally {
  server.kill("SIGTERM");
  await rm(databaseDirectory, { recursive: true, force: true });
}
