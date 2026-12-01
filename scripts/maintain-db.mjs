#!/usr/bin/env node
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const databasePath = resolve(process.env.AIF_DB_PATH ?? "data/aif-study.db");
mkdirSync(dirname(databasePath), { recursive: true });
const database = new DatabaseSync(databasePath);
database.exec("PRAGMA busy_timeout = 5000; PRAGMA optimize; PRAGMA wal_checkpoint(TRUNCATE);");
const backupPath = `${databasePath}.${new Date().toISOString().replace(/[:.]/g, "-")}.backup`;
copyFileSync(databasePath, backupPath);
console.log(JSON.stringify({ databasePath, backupPath, sizeBytes: database.prepare("SELECT page_count * page_size AS bytes FROM pragma_page_count(), pragma_page_size()").get()?.bytes ?? null }));
