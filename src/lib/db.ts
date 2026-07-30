import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { isMealType } from "./meals";
import type { LogEntry } from "./types";

const DB_DIR = path.join(process.cwd(), "db");
const DB_PATH = path.join(DB_DIR, "calorie-tracker.db");

function createConnection(): Database.Database {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS log_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      food_id TEXT NOT NULL,
      food_name TEXT NOT NULL,
      calories REAL NOT NULL,
      protein REAL NOT NULL,
      carbs REAL NOT NULL,
      fat REAL NOT NULL,
      serving_size TEXT NOT NULL,
      quantity REAL NOT NULL DEFAULT 1,
      logged_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_log_entries_date ON log_entries(logged_date);
  `);
  migrateAddMealType(db);
  return db;
}

/**
 * `meal_type` arrived after the first release, so databases created before it
 * need the column added rather than recreated — existing rows keep their data
 * and land in "snack", which is the honest answer for an entry logged when the
 * app had no concept of meals.
 */
function migrateAddMealType(db: Database.Database): void {
  const columns = db
    .prepare(`PRAGMA table_info(log_entries)`)
    .all() as { name: string }[];
  if (columns.some((c) => c.name === "meal_type")) return;
  db.exec(
    `ALTER TABLE log_entries ADD COLUMN meal_type TEXT NOT NULL DEFAULT 'snack'`
  );
}

// Cache the connection on globalThis so Next.js dev-mode module reloads
// (HMR) reuse the same open handle instead of leaking new ones.
const globalForDb = globalThis as unknown as { __calorieTrackerDb?: Database.Database };

const db = globalForDb.__calorieTrackerDb ?? createConnection();
if (process.env.NODE_ENV !== "production") {
  globalForDb.__calorieTrackerDb = db;
}

interface LogEntryRow {
  id: number;
  food_id: string;
  food_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving_size: string;
  quantity: number;
  meal_type: string;
  logged_date: string;
  created_at: string;
}

function rowToLogEntry(row: LogEntryRow): LogEntry {
  return {
    id: row.id,
    foodId: row.food_id,
    foodName: row.food_name,
    calories: row.calories,
    protein: row.protein,
    carbs: row.carbs,
    fat: row.fat,
    servingSize: row.serving_size,
    quantity: row.quantity,
    mealType: isMealType(row.meal_type) ? row.meal_type : "snack",
    loggedDate: row.logged_date,
    createdAt: row.created_at,
  };
}

export function getLogEntriesForDate(date: string): LogEntry[] {
  const rows = db
    .prepare(
      `SELECT * FROM log_entries WHERE logged_date = ? ORDER BY created_at ASC, id ASC`
    )
    .all(date) as LogEntryRow[];
  return rows.map(rowToLogEntry);
}

export function insertLogEntry(
  entry: Omit<LogEntry, "id" | "createdAt">
): LogEntry {
  const result = db
    .prepare(
      `INSERT INTO log_entries
        (food_id, food_name, calories, protein, carbs, fat, serving_size, quantity, meal_type, logged_date)
       VALUES (@foodId, @foodName, @calories, @protein, @carbs, @fat, @servingSize, @quantity, @mealType, @loggedDate)`
    )
    .run(entry);

  const row = db
    .prepare(`SELECT * FROM log_entries WHERE id = ?`)
    .get(result.lastInsertRowid) as LogEntryRow;
  return rowToLogEntry(row);
}

/**
 * Insert several entries at once inside a single transaction, so confirming a
 * multi-item AI estimate either logs every food or none of them.
 */
export function insertLogEntries(
  entries: Omit<LogEntry, "id" | "createdAt">[]
): LogEntry[] {
  const insertMany = db.transaction(
    (batch: Omit<LogEntry, "id" | "createdAt">[]) => batch.map(insertLogEntry)
  );
  return insertMany(entries);
}

export function deleteLogEntry(id: number): void {
  db.prepare(`DELETE FROM log_entries WHERE id = ?`).run(id);
}
