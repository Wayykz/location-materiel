import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { db, migrate } from './index.js';

const SEEDS_DIR = path.join(import.meta.dirname, 'seeds');

export function resetDatabase() {
  db.exec('PRAGMA foreign_keys = OFF;');
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all();
  for (const { name } of tables) {
    db.exec(`DROP TABLE IF EXISTS "${name}"`);
  }
  db.exec('PRAGMA foreign_keys = ON;');
  migrate();
}

/** Vide la base puis exécute les fichiers de seeds/ dans l'ordre. */
export async function seedDatabase() {
  resetDatabase();
  const files = fs
    .readdirSync(SEEDS_DIR)
    .filter((file) => file.endsWith('.js'))
    .sort();
  for (const file of files) {
    const module = await import(pathToFileURL(path.join(SEEDS_DIR, file)).href);
    module.default(db);
  }
}
