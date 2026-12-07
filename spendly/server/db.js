import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function openDatabase(filename) {
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  db.function('fold_text', { deterministic: true }, (value) =>
    value.normalize('NFC').toLocaleLowerCase('lt-LT'),
  );
  db.exec(readFileSync(new URL('../database/schema.sql', import.meta.url), 'utf8'));
  return db;
}
