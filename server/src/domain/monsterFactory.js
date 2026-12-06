import { getMonster } from '../data/monsters.js';
import { getZone } from '../data/zones.js';
import { deriveStats, emptyBonus } from './stats.js';
import { monsterRewards } from './formulas.js';

/** Met à l'échelle les stats primaires d'un monstre selon son niveau réel. */
export function scaleMonsterPrimary(monster, level) {
  const delta = Math.max(0, level - monster.baseLevel);
  const factor = 1 + delta * 0.09;
  const out = {};
  for (const key of ['str', 'agi', 'int', 'vit', 'luck']) {
    out[key] = Math.max(1, Math.round(monster.primary[key] * factor));
  }
  return out;
}

/** Construit un combattant prêt à l'emploi à partir d'un id de monstre. */
export function createMonsterCombatant(monsterId, level, slot) {
  const monster = getMonster(monsterId);
  if (!monster) throw new Error(`Monstre inconnu: ${monsterId}`);

  const realLevel = Math.max(1, Math.round(level ?? monster.baseLevel));
  const primary = scaleMonsterPrimary(monster, realLevel);
  const bonus = { ...emptyBonus(), ...(monster.bonus ?? {}) };
  const stats = deriveStats({ level: realLevel, primary, bonus, element: monster.element });
  const rewards = monsterRewards(monster, realLevel);

  return {
    id: `e${slot}`,
    side: 'enemy',
    monsterId: monster.id,
    name: monster.name,
    icon: monster.icon,
    element: monster.element,
    level: realLevel,
    isBoss: Boolean(monster.boss),
    ai: monster.ai ?? 'aggressive',
    baseStats: stats,
    hp: stats.maxHp,
    mp: stats.maxMp,
    maxHp: stats.maxHp,
    maxMp: stats.maxMp,
    atb: 0,
    alive: true,
    defending: false,
    statuses: [],
    cooldowns: {},
    moves: monster.moves,
    rewards,
    loot: monster.loot ?? [],
  };
}

/** Tire un groupe d'ennemis aléatoire pour une zone. */
export function rollEncounter(zoneId, rng, playerLevel = 1) {
  const zone = getZone(zoneId);
  if (!zone) throw new Error(`Zone inconnue: ${zoneId}`);

  const [minSize, maxSize] = zone.groupSize;
  const size = rng.int(minSize, maxSize);
  const [minLevel, maxLevel] = zone.levelRange;

  // Plafond souple : un personnage de niveau 1 ne tombe pas sur un monstre
  // de niveau 5 dès sa première sortie, mais un vétéran retrouve du répondant.
  const ceiling = Math.max(minLevel, Math.min(maxLevel, playerLevel + 1));

  const encounter = [];
  for (let i = 0; i < size; i += 1) {
    const monsterId = rng.pick(zone.pool);
    const level = Math.max(1, rng.int(minLevel, ceiling));
    encounter.push({ id: monsterId, level });
  }
  return encounter;
}

/** Tire le butin d'un monstre vaincu. La chance augmente les probabilités. */
export function rollLoot(combatant, rng, luck = 0) {
  const bonus = 1 + Math.min(0.5, luck * 0.01);
  const drops = [];
  for (const entry of combatant.loot ?? []) {
    if (!rng.chance(Math.min(1, entry.chance * bonus))) continue;
    drops.push({ itemId: entry.itemId, quantity: rng.int(entry.min ?? 1, entry.max ?? 1) });
  }
  return drops;
}
