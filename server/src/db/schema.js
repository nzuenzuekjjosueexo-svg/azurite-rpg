/**
 * Définition du schéma relationnel — source unique pour :
 *  - la génération du DDL SQLite (scripts/initDb.js)
 *  - les valeurs par défaut appliquées à la création
 *  - la conversion des types (booléens, dates)
 *
 * Il reflète exactement `docs/schema.prisma`. Si vous migrez vers Prisma ou
 * PostgreSQL, c'est ce fichier qui devient inutile : le reste du code parle
 * déjà l'API Prisma (voir src/db/client.js).
 */

export const MODELS = {
  player: {
    table: 'Player',
    fields: {
      id: { type: 'text', pk: true, default: 'uuid' },
      name: { type: 'text', notNull: true },
      createdAt: { type: 'datetime', default: 'now' },
    },
    indexes: [],
  },

  character: {
    table: 'Character',
    fields: {
      id: { type: 'text', pk: true, default: 'uuid' },
      playerId: { type: 'text', notNull: true, references: 'Player(id)', onDelete: 'CASCADE' },
      name: { type: 'text', notNull: true },
      classId: { type: 'text', notNull: true },
      level: { type: 'int', default: 1 },
      xp: { type: 'int', default: 0 },
      gold: { type: 'int', default: 120 },
      statPoints: { type: 'int', default: 0 },
      skillPoints: { type: 'int', default: 1 },
      str: { type: 'int', default: 5 },
      agi: { type: 'int', default: 5 },
      int: { type: 'int', default: 5 },
      vit: { type: 'int', default: 5 },
      luck: { type: 'int', default: 5 },
      currentHp: { type: 'int', default: 1 },
      currentMp: { type: 'int', default: 1 },
      zoneId: { type: 'text', default: 'verdant_hollow' },
      unlocked: { type: 'text', default: '["verdant_hollow"]' },
      defeats: { type: 'int', default: 0 },
      victories: { type: 'int', default: 0 },
      chapterIndex: { type: 'int', default: 0 },
      nodeIndex: { type: 'int', default: 0 },
      storyFlags: { type: 'text', default: '{}' },
      completedChapters: { type: 'text', default: '[]' },
      storyComplete: { type: 'bool', default: false },
      createdAt: { type: 'datetime', default: 'now' },
      updatedAt: { type: 'datetime', default: 'now', updatedAt: true },
    },
    indexes: [['playerId']],
  },

  inventoryItem: {
    table: 'InventoryItem',
    fields: {
      id: { type: 'text', pk: true, default: 'uuid' },
      characterId: { type: 'text', notNull: true, references: 'Character(id)', onDelete: 'CASCADE' },
      itemId: { type: 'text', notNull: true },
      quantity: { type: 'int', default: 1 },
      equippedSlot: { type: 'text', nullable: true, default: null },
    },
    indexes: [['characterId']],
  },

  learnedSkill: {
    table: 'LearnedSkill',
    fields: {
      id: { type: 'text', pk: true, default: 'uuid' },
      characterId: { type: 'text', notNull: true, references: 'Character(id)', onDelete: 'CASCADE' },
      skillId: { type: 'text', notNull: true },
      rank: { type: 'int', default: 1 },
    },
    indexes: [['characterId']],
    unique: [['characterId', 'skillId']],
  },

  battle: {
    table: 'Battle',
    fields: {
      id: { type: 'text', pk: true, default: 'uuid' },
      characterId: { type: 'text', notNull: true, references: 'Character(id)', onDelete: 'CASCADE' },
      zoneId: { type: 'text', notNull: true },
      status: { type: 'text', default: 'active' },
      origin: { type: 'text', default: 'free' },
      storyChapter: { type: 'int', nullable: true, default: null },
      storyNode: { type: 'int', nullable: true, default: null },
      seed: { type: 'text', notNull: true },
      turn: { type: 'int', default: 0 },
      stateJson: { type: 'text', notNull: true },
      logJson: { type: 'text', default: '[]' },
      rewardJson: { type: 'text', nullable: true, default: null },
      createdAt: { type: 'datetime', default: 'now' },
      updatedAt: { type: 'datetime', default: 'now', updatedAt: true },
    },
    indexes: [['characterId']],
  },

  saveSlot: {
    table: 'SaveSlot',
    fields: {
      id: { type: 'text', pk: true, default: 'uuid' },
      playerId: { type: 'text', notNull: true, references: 'Player(id)', onDelete: 'CASCADE' },
      slot: { type: 'int', notNull: true },
      label: { type: 'text', notNull: true },
      payloadJson: { type: 'text', notNull: true },
      createdAt: { type: 'datetime', default: 'now' },
      updatedAt: { type: 'datetime', default: 'now', updatedAt: true },
    },
    indexes: [['playerId']],
    unique: [['playerId', 'slot']],
  },
};

/** Relations chargées via `include`. */
export const RELATIONS = {
  character: {
    inventory: { model: 'inventoryItem', foreignKey: 'characterId' },
    learnedSkills: { model: 'learnedSkill', foreignKey: 'characterId' },
    battles: { model: 'battle', foreignKey: 'characterId' },
  },
  player: {
    characters: { model: 'character', foreignKey: 'playerId' },
    saves: { model: 'saveSlot', foreignKey: 'playerId' },
  },
};

const SQL_TYPES = { text: 'TEXT', int: 'INTEGER', bool: 'INTEGER', datetime: 'TEXT' };

/** Génère le DDL complet de la base. */
export function buildDDL() {
  const statements = [];

  for (const model of Object.values(MODELS)) {
    const columns = [];
    const constraints = [];

    for (const [name, field] of Object.entries(model.fields)) {
      const parts = [`"${name}"`, SQL_TYPES[field.type]];
      if (field.pk) parts.push('PRIMARY KEY');
      else if (field.notNull) parts.push('NOT NULL');
      columns.push(parts.join(' '));

      if (field.references) {
        const [refTable, refColumn] = field.references.replace(')', '').split('(');
        constraints.push(
          `FOREIGN KEY ("${name}") REFERENCES "${refTable}"("${refColumn}") ON DELETE ${field.onDelete ?? 'CASCADE'}`,
        );
      }
    }

    for (const cols of model.unique ?? []) {
      constraints.push(`UNIQUE (${cols.map((c) => `"${c}"`).join(', ')})`);
    }

    statements.push(
      `CREATE TABLE IF NOT EXISTS "${model.table}" (\n  ${[...columns, ...constraints].join(',\n  ')}\n);`,
    );

    for (const cols of model.indexes ?? []) {
      const indexName = `idx_${model.table}_${cols.join('_')}`;
      statements.push(
        `CREATE INDEX IF NOT EXISTS "${indexName}" ON "${model.table}" (${cols.map((c) => `"${c}"`).join(', ')});`,
      );
    }
  }

  return statements;
}

export function dropAllDDL() {
  return Object.values(MODELS)
    .slice()
    .reverse()
    .map((model) => `DROP TABLE IF EXISTS "${model.table}";`);
}
