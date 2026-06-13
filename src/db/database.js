import path from "node:path";
import sqlite3 from "sqlite3";

import { config } from "../config.js";

const sqlitePathFromUrl = (databaseUrl) => {
  if (databaseUrl.startsWith("sqlite:///")) {
    return databaseUrl.replace("sqlite:///", "");
  }
  if (databaseUrl.startsWith("sqlite://")) {
    return databaseUrl.replace("sqlite://", "");
  }
  return databaseUrl;
};

const dbPath = path.resolve(sqlitePathFromUrl(config.databaseUrl));
const sqlite = sqlite3.verbose();

export const db = new sqlite.Database(dbPath);

export const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(error) {
      if (error) {
        reject(error);
        return;
      }
      resolve({ id: this.lastID, changes: this.changes });
    });
  });

export const get = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(row);
    });
  });

export const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(rows);
    });
  });

export const initDb = async () => {
  await run(`
    CREATE TABLE IF NOT EXISTS certificate_extractions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
      ocr_text TEXT NOT NULL,
      extracted_json TEXT NOT NULL,
      model_used TEXT NOT NULL
    )
  `);
};

