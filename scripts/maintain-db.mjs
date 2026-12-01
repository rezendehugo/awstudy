#!/usr/bin/env node
import { chmodSync, linkSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { backup, DatabaseSync } from "node:sqlite";

const databasePath = resolve(process.env.AIF_DB_PATH ?? "data/aif-study.db");
if (!statSync(databasePath, { throwIfNoEntry: false })?.isFile()) {
  throw new Error(`Database file does not exist or is not a regular file: ${databasePath}`);
}

const database = new DatabaseSync(databasePath);
const backupPath = `${databasePath}.${new Date().toISOString().replace(/[:.]/g, "-")}.backup`;
try {
  database.exec("PRAGMA busy_timeout = 5000; PRAGMA optimize;");
  const checkpoint = database.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get();
  if (checkpoint?.busy !== 0) {
    throw new Error("WAL checkpoint could not complete. Stop the service and other database clients before retrying.");
  }

  const stagingDirectory = mkdtempSync(join(dirname(databasePath), ".sqlite-backup-"));
  try {
    const stagedBackup = join(stagingDirectory, "database.db");
    await backup(database, stagedBackup);
    chmodSync(stagedBackup, 0o600);

    const restored = new DatabaseSync(stagedBackup, { readOnly: true });
    try {
      const check = restored.prepare("PRAGMA integrity_check").all();
      if (check.length !== 1 || check[0]?.integrity_check !== "ok") {
        throw new Error("SQLite backup failed integrity verification");
      }
      const attempts = restored.prepare("PRAGMA main.table_list('attempts')").get();
      const columns = restored.prepare("PRAGMA main.table_info('attempts')").all();
      const columnNames = new Set(columns.map(({ name }) => name));
      if (attempts?.type !== "table" || !["id", "guest_id", "started_at"].every((name) => columnNames.has(name))) {
        throw new Error("SQLite backup is missing the study attempts schema");
      }
    } finally {
      restored.close();
    }

    // Publish the verified file without replacing another completed backup.
    linkSync(stagedBackup, backupPath);
  } finally {
    rmSync(stagingDirectory, { recursive: true, force: true });
  }
} finally {
  database.close();
}
console.log(JSON.stringify({ databasePath, backupPath, sizeBytes: statSync(backupPath).size }));
