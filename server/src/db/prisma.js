import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createDatabaseClient } from './client.js';

/**
 * Point d'entrée unique de la persistance.
 *
 * Pour passer au vrai Prisma (PostgreSQL en production, par exemple) :
 *   1. `npm i @prisma/client && npm i -D prisma`
 *   2. copier `docs/schema.prisma` dans `prisma/schema.prisma`
 *   3. `npx prisma migrate dev`
 *   4. remplacer le corps de ce fichier par :
 *        import { PrismaClient } from '@prisma/client';
 *        export const prisma = new PrismaClient();
 * Aucun service n'a besoin d'être modifié : l'API appelée est la même.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, '../../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const url = process.env.DATABASE_URL ?? 'file:./data/azurite.db';
const filename = url.startsWith('file:')
  ? path.resolve(here, '../../', url.slice('file:'.length))
  : url;

const globalForDb = globalThis;

export const prisma = globalForDb.__azuriteDb ?? createDatabaseClient(filename);

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__azuriteDb = prisma;
}

export const databaseFile = filename;
