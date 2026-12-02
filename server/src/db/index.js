import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';

const SCHEMA_DIR = path.join(import.meta.dirname, 'schema');

function open(file) {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  const database = new DatabaseSync(file);
  database.exec('PRAGMA foreign_keys = ON;');
  if (file !== ':memory:') database.exec('PRAGMA journal_mode = WAL;');
  return database;
}

export const db = open(config.dbPath);

/** Exécute tous les fichiers .sql du dossier schema/ dans l'ordre alphabétique. */
export function migrate() {
  const files = fs
    .readdirSync(SCHEMA_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();
  for (const file of files) {
    db.exec(fs.readFileSync(path.join(SCHEMA_DIR, file), 'utf8'));
  }
}

export function transaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
