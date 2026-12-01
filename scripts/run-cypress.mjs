import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

const databaseDirectory = await mkdtemp(join(tmpdir(), "cloud-certification-lab-cypress-"));
const databasePath = join(databaseDirectory, "study.db");
const port = "4187";
const server = spawn(process.execPath, ["--experimental-strip-types", "server/index.ts"], {
  env: { ...process.env, AIF_DB_PATH: databasePath, NODE_ENV: "test", PORT: port },
  stdio: "inherit",
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Cypress server did not become healthy within 15 seconds");
}

try {
  await waitForServer();
  const cypress = spawn(process.execPath, ["node_modules/cypress/bin/cypress", "run", "--browser", "electron"], {
    env: { ...process.env, CYPRESS_BASE_URL: `http://127.0.0.1:${port}` },
    stdio: "inherit",
  });
  const exitCode = await new Promise((resolve) => cypress.on("exit", (code) => resolve(code ?? 1)));
  process.exitCode = exitCode;
} finally {
  server.kill("SIGTERM");
  await rm(databaseDirectory, { recursive: true, force: true });
}
