import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Initializes and returns the SQLite database connection with required schema.
 * Uses Node.js built-in node:sqlite to avoid native addon build issues.
 */
export function createDatabase(dbPath) {
  const resolvedPath = dbPath || path.resolve(process.cwd(), 'data', 'gasosa.sqlite');

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS fipe_cache (
      cache_key TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fuel_checks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand_name TEXT NOT NULL,
      model_name TEXT NOT NULL,
      year_label TEXT NOT NULL,
      cc INTEGER,
      category TEXT,
      fuel_type TEXT NOT NULL,
      road_type TEXT NOT NULL,
      distance_km REAL NOT NULL,
      liters REAL NOT NULL,
      fuel_price REAL,
      kml_actual REAL NOT NULL,
      kml_expected_avg REAL NOT NULL,
      kml_expected_min REAL NOT NULL,
      kml_expected_max REAL NOT NULL,
      rating TEXT NOT NULL,
      status_label TEXT NOT NULL,
      cost_per_km REAL,
      total_cost REAL,
      estimated_range_km REAL,
      reference_source TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  return db;
}
