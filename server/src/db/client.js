import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { MODELS, RELATIONS, buildDDL } from './schema.js';

/**
 * Client de persistance minimaliste au-dessus de `node:sqlite` (module intégré
 * à Node ≥ 22.5 : aucune dépendance native à compiler, aucun binaire à
 * télécharger).
 *
 * Il expose délibérément la même surface que Prisma Client
 * (`findUnique`, `findFirst`, `findMany`, `create`, `update`, `updateMany`,
 * `delete`, `deleteMany`, `createMany`, `$transaction`, `$disconnect`) pour les
 * cas d'usage du projet. Conséquence : migrer vers le vrai Prisma revient à
 * changer une seule ligne d'import dans `src/db/prisma.js`, sans toucher aux
 * services. Le schéma Prisma équivalent est conservé dans `docs/schema.prisma`.
 *
 * Limites assumées (volontaires, pour rester lisible) :
 *  - `where` en égalité stricte uniquement (pas de `contains`, `gt`, `in`…)
 *  - `orderBy` sur une seule colonne
 *  - `include` sur les relations 1-N déclarées dans schema.js
 */

/* ------------------------------------------------------------------ */
/*  Conversions                                                        */
/* ------------------------------------------------------------------ */

function toStorage(field, value) {
  if (value === null || value === undefined) return null;
  switch (field.type) {
    case 'bool':
      return value ? 1 : 0;
    case 'int':
      return Math.round(Number(value));
    case 'datetime':
      return value instanceof Date ? value.toISOString() : String(value);
    default:
      return typeof value === 'string' ? value : String(value);
  }
}

function fromStorage(field, value) {
  if (value === null || value === undefined) return null;
  switch (field.type) {
    case 'bool':
      return Boolean(value);
    case 'int':
      return Number(value);
    default:
      return value;
  }
}

function defaultValue(field) {
  if (field.default === 'uuid') return randomUUID();
  if (field.default === 'now') return new Date().toISOString();
  if (field.default === undefined) return field.nullable ? null : null;
  return field.default;
}

/* ------------------------------------------------------------------ */
/*  Construction des requêtes                                          */
/* ------------------------------------------------------------------ */

function buildWhere(model, where = {}) {
  const clauses = [];
  const params = [];

  for (const [key, raw] of Object.entries(where)) {
    const field = model.fields[key];
    if (!field) throw new Error(`Champ inconnu dans where: ${model.table}.${key}`);
    if (raw === null) {
      clauses.push(`"${key}" IS NULL`);
    } else if (typeof raw === 'object' && !(raw instanceof Date)) {
      throw new Error(`Opérateur non supporté sur ${model.table}.${key}`);
    } else {
      clauses.push(`"${key}" = ?`);
      params.push(toStorage(field, raw));
    }
  }

  return { sql: clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '', params };
}

function buildOrderBy(model, orderBy) {
  if (!orderBy) return '';
  const [key, direction] = Object.entries(orderBy)[0] ?? [];
  if (!key || !model.fields[key]) return '';
  return ` ORDER BY "${key}" ${String(direction).toLowerCase() === 'desc' ? 'DESC' : 'ASC'}`;
}

function hydrate(model, row) {
  if (!row) return null;
  const out = {};
  for (const [key, field] of Object.entries(model.fields)) {
    out[key] = fromStorage(field, row[key]);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  Delegate par modèle                                                */
/* ------------------------------------------------------------------ */

function createDelegate(db, modelName) {
  const model = MODELS[modelName];
  const relations = RELATIONS[modelName] ?? {};
  let registry = null; // rempli après création de tous les delegates

  const attachIncludes = (row, include) => {
    if (!row || !include) return row;
    for (const [relationName, wanted] of Object.entries(include)) {
      if (!wanted) continue;
      const relation = relations[relationName];
      if (!relation) throw new Error(`Relation inconnue: ${modelName}.${relationName}`);
      row[relationName] = registry[relation.model].findManySync({
        where: { [relation.foreignKey]: row.id },
      });
    }
    return row;
  };

  const delegate = {
    __bindRegistry(all) {
      registry = all;
    },

    findManySync({ where = {}, orderBy, include } = {}) {
      const clause = buildWhere(model, where);
      const sql = `SELECT * FROM "${model.table}"${clause.sql}${buildOrderBy(model, orderBy)}`;
      const rows = db.prepare(sql).all(...clause.params).map((row) => hydrate(model, row));
      return include ? rows.map((row) => attachIncludes(row, include)) : rows;
    },

    async findMany(args) {
      return delegate.findManySync(args);
    },

    async findFirst(args = {}) {
      const rows = delegate.findManySync(args);
      return rows[0] ?? null;
    },

    async findUnique({ where, include } = {}) {
      return delegate.findFirst({ where, include });
    },

    async create({ data, include } = {}) {
      const record = {};
      for (const [key, field] of Object.entries(model.fields)) {
        const provided = data?.[key];
        record[key] = provided === undefined ? defaultValue(field) : provided;
      }

      const columns = Object.keys(model.fields);
      const values = columns.map((key) => toStorage(model.fields[key], record[key]));
      const sql = `INSERT INTO "${model.table}" (${columns.map((c) => `"${c}"`).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
      db.prepare(sql).run(...values);

      return delegate.findUnique({ where: { id: record.id }, include });
    },

    async createMany({ data = [] } = {}) {
      let count = 0;
      for (const entry of data) {
        await delegate.create({ data: entry });
        count += 1;
      }
      return { count };
    },

    async update({ where, data, include } = {}) {
      const existing = await delegate.findFirst({ where });
      if (!existing) {
        const error = new Error(`Enregistrement introuvable dans ${model.table}`);
        error.status = 404;
        throw error;
      }

      const sets = [];
      const params = [];

      for (const [key, raw] of Object.entries(data ?? {})) {
        const field = model.fields[key];
        if (!field) throw new Error(`Champ inconnu dans data: ${model.table}.${key}`);

        if (raw && typeof raw === 'object' && !(raw instanceof Date)) {
          if ('increment' in raw) {
            sets.push(`"${key}" = "${key}" + ?`);
            params.push(Math.round(Number(raw.increment)));
            continue;
          }
          if ('decrement' in raw) {
            sets.push(`"${key}" = "${key}" - ?`);
            params.push(Math.round(Number(raw.decrement)));
            continue;
          }
          if ('set' in raw) {
            sets.push(`"${key}" = ?`);
            params.push(toStorage(field, raw.set));
            continue;
          }
          throw new Error(`Opérateur non supporté sur ${model.table}.${key}`);
        }

        sets.push(`"${key}" = ?`);
        params.push(toStorage(field, raw));
      }

      for (const [key, field] of Object.entries(model.fields)) {
        if (field.updatedAt && !(key in (data ?? {}))) {
          sets.push(`"${key}" = ?`);
          params.push(new Date().toISOString());
        }
      }

      if (sets.length > 0) {
        const clause = buildWhere(model, { id: existing.id });
        db.prepare(`UPDATE "${model.table}" SET ${sets.join(', ')}${clause.sql}`).run(
          ...params,
          ...clause.params,
        );
      }

      return delegate.findUnique({ where: { id: existing.id }, include });
    },

    async updateMany({ where = {}, data = {} } = {}) {
      const rows = delegate.findManySync({ where });
      for (const row of rows) {
        await delegate.update({ where: { id: row.id }, data });
      }
      return { count: rows.length };
    },

    async delete({ where } = {}) {
      const existing = await delegate.findFirst({ where });
      if (!existing) {
        const error = new Error(`Enregistrement introuvable dans ${model.table}`);
        error.status = 404;
        throw error;
      }
      db.prepare(`DELETE FROM "${model.table}" WHERE "id" = ?`).run(existing.id);
      return existing;
    },

    async deleteMany({ where = {} } = {}) {
      const clause = buildWhere(model, where);
      const rows = delegate.findManySync({ where });
      db.prepare(`DELETE FROM "${model.table}"${clause.sql}`).run(...clause.params);
      return { count: rows.length };
    },

    async count({ where = {} } = {}) {
      return delegate.findManySync({ where }).length;
    },
  };

  return delegate;
}

/* ------------------------------------------------------------------ */
/*  Client                                                             */
/* ------------------------------------------------------------------ */

export function createDatabaseClient(filename) {
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  for (const statement of buildDDL()) db.exec(statement);

  const client = { __db: db };
  for (const modelName of Object.keys(MODELS)) {
    client[modelName] = createDelegate(db, modelName);
  }
  for (const modelName of Object.keys(MODELS)) {
    client[modelName].__bindRegistry(client);
  }

  /**
   * Les opérations de ce client sont synchrones en interne : passer un tableau
   * d'appels déjà lancés préserve donc l'ordre d'écriture, comme avec Prisma.
   */
  client.$transaction = async (operations) => {
    if (typeof operations === 'function') return operations(client);
    return Promise.all(operations);
  };

  client.$disconnect = async () => {
    try {
      db.close();
    } catch {
      /* déjà fermée */
    }
  };

  client.$raw = db;
  return client;
}
