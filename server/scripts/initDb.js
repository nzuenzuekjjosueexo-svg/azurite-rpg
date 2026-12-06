/**
 * Crée (ou recrée avec --force) le schéma SQLite.
 * Usage : node scripts/initDb.js [--force]
 */
import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { buildDDL, dropAllDDL, MODELS } from '../src/db/schema.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL ?? 'file:./data/azurite.db';
const filename = path.resolve(here, '..', url.startsWith('file:') ? url.slice('file:'.length) : url);

fs.mkdirSync(path.dirname(filename), { recursive: true });

const force = process.argv.includes('--force');
const db = new DatabaseSync(filename);

db.exec('PRAGMA foreign_keys = OFF;');
if (force) {
  for (const statement of dropAllDDL()) db.exec(statement);
}
for (const statement of buildDDL()) db.exec(statement);
db.exec('PRAGMA foreign_keys = ON;');
db.close();

console.log(`\n🗄️  Base ${force ? 'réinitialisée' : 'prête'} : ${filename}`);
console.log(`   tables : ${Object.values(MODELS).map((m) => m.table).join(', ')}\n`);
