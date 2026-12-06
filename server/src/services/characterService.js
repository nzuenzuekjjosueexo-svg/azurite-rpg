import { prisma } from '../db/prisma.js';
import { getClass, CLASS_LIST } from '../data/classes.js';
import { getItem } from '../data/items.js';
import { getSkill, skillsForClass } from '../data/skills.js';
import { deriveStats, mergeBonuses, emptyBonus, PRIMARY_STATS } from '../domain/stats.js';
import { applyXp, xpToNext, MAX_LEVEL } from '../domain/formulas.js';
import { addItemsToCharacter } from './inventoryService.js';
import { badRequest, conflict, notFound } from '../utils/HttpError.js';

const parseJson = (value, fallback) => {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const INCLUDE = { inventory: true, learnedSkills: true };

/* ------------------------------------------------------------------ */
/*  Lecture                                                            */
/* ------------------------------------------------------------------ */

export async function loadCharacter(characterId) {
  const character = await prisma.character.findUnique({
    where: { id: characterId },
    include: INCLUDE,
  });
  if (!character) throw notFound('Personnage introuvable.');
  return character;
}

/** Bonus d'équipement + stats dérivées finales. */
export function computeStats(character) {
  const classDef = getClass(character.classId);
  const equipped = character.inventory.filter((row) => row.equippedSlot);
  const bonuses = equipped.map((row) => getItem(row.itemId)?.bonus ?? {});
  const bonus = mergeBonuses([emptyBonus(), ...bonuses]);

  const stats = deriveStats({
    level: character.level,
    primary: {
      str: character.str, agi: character.agi, int: character.int,
      vit: character.vit, luck: character.luck,
    },
    bonus,
    element: classDef?.element ?? 'neutral',
  });

  const equipment = { weapon: null, armor: null, accessory: null };
  for (const row of equipped) {
    equipment[row.equippedSlot] = { inventoryItemId: row.id, ...getItem(row.itemId) };
  }

  return { stats, bonus, equipment, classDef };
}

export function serializeCharacter(character) {
  const { stats, equipment, classDef } = computeStats(character);
  const known = new Set(character.learnedSkills.map((s) => s.skillId));

  const available = skillsForClass(character.classId).map((skill) => ({
    ...skill,
    known: known.has(skill.id),
    unlockable:
      !known.has(skill.id) &&
      skill.requires.every((req) => known.has(req)) &&
      character.skillPoints >= skill.spCost,
    missingRequirements: skill.requires.filter((req) => !known.has(req)),
  }));

  return {
    id: character.id,
    playerId: character.playerId,
    name: character.name,
    classId: character.classId,
    className: classDef?.name ?? character.classId,
    classIcon: classDef?.icon ?? '🧝',
    accent: classDef?.accent ?? '#38bdf8',
    element: classDef?.element ?? 'neutral',
    level: character.level,
    maxLevel: MAX_LEVEL,
    xp: character.xp,
    xpToNext: xpToNext(character.level),
    gold: character.gold,
    statPoints: character.statPoints,
    skillPoints: character.skillPoints,
    primary: {
      str: character.str, agi: character.agi, int: character.int,
      vit: character.vit, luck: character.luck,
    },
    stats,
    hp: Math.min(character.currentHp, stats.maxHp),
    mp: Math.min(character.currentMp, stats.maxMp),
    maxHp: stats.maxHp,
    maxMp: stats.maxMp,
    zoneId: character.zoneId,
    unlockedZones: parseJson(character.unlocked, ['verdant_hollow']),
    victories: character.victories,
    defeats: character.defeats,
    story: {
      chapterIndex: character.chapterIndex,
      nodeIndex: character.nodeIndex,
      completedChapters: parseJson(character.completedChapters, []),
      flags: parseJson(character.storyFlags, {}),
      complete: character.storyComplete,
    },
    equipment,
    inventory: character.inventory
      .map((row) => ({
        id: row.id,
        itemId: row.itemId,
        quantity: row.quantity,
        equippedSlot: row.equippedSlot,
        item: getItem(row.itemId),
      }))
      .filter((row) => row.item)
      .sort((a, b) => a.item.kind.localeCompare(b.item.kind) || a.item.name.localeCompare(b.item.name)),
    skills: {
      known: [...known].map((id) => getSkill(id)).filter(Boolean),
      tree: available,
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Création                                                           */
/* ------------------------------------------------------------------ */

export async function createPlayer(name) {
  return prisma.player.create({ data: { name: name?.trim() || 'Voyageur' } });
}

export async function createCharacter({ playerId, name, classId }) {
  const classDef = getClass(classId);
  if (!classDef) throw badRequest(`Classe inconnue: ${classId}`);

  const player = await prisma.player.findUnique({ where: { id: playerId } });
  if (!player) throw notFound('Joueur introuvable.');

  const provisional = deriveStats({
    level: 1,
    primary: classDef.base,
    bonus: emptyBonus(),
    element: classDef.element,
  });

  const character = await prisma.character.create({
    data: {
      playerId,
      name: name.trim(),
      classId,
      ...classDef.base,
      currentHp: provisional.maxHp,
      currentMp: provisional.maxMp,
      skillPoints: 1,
    },
  });

  for (const skillId of classDef.startSkills) {
    await prisma.learnedSkill.create({ data: { characterId: character.id, skillId } });
  }

  for (const entry of classDef.startItems) {
    await addItemsToCharacter(character.id, [{ itemId: entry.itemId, quantity: entry.quantity }]);
  }
  // Équipement initial
  for (const entry of classDef.startItems.filter((e) => e.equip)) {
    const row = await prisma.inventoryItem.findFirst({
      where: { characterId: character.id, itemId: entry.itemId },
    });
    if (row) {
      await prisma.inventoryItem.update({ where: { id: row.id }, data: { equippedSlot: entry.equip } });
    }
  }

  const full = await loadCharacter(character.id);
  const { stats } = computeStats(full);
  await prisma.character.update({
    where: { id: character.id },
    data: { currentHp: stats.maxHp, currentMp: stats.maxMp },
  });

  return loadCharacter(character.id);
}

/* ------------------------------------------------------------------ */
/*  Progression                                                        */
/* ------------------------------------------------------------------ */

/** Applique XP, or et objets. Gère la montée de niveau et la croissance de classe. */
export async function grantRewards(characterId, { xp = 0, gold = 0, items = [], heal = null }) {
  const character = await loadCharacter(characterId);
  const classDef = getClass(character.classId);

  const progression = applyXp({ level: character.level, xp: character.xp }, xp);
  const growth = classDef?.growth ?? { str: 1, agi: 1, int: 1, vit: 1, luck: 1 };
  const levels = progression.levelsGained;

  const data = {
    level: progression.level,
    xp: progression.xp,
    gold: Math.max(0, character.gold + gold),
    statPoints: character.statPoints + progression.statPointsGained,
    skillPoints: character.skillPoints + progression.skillPointsGained,
    str: character.str + growth.str * levels,
    agi: character.agi + growth.agi * levels,
    int: character.int + growth.int * levels,
    vit: character.vit + growth.vit * levels,
    luck: character.luck + growth.luck * levels,
  };

  await prisma.character.update({ where: { id: characterId }, data });

  if (items.length > 0) await addItemsToCharacter(characterId, items);

  const updated = await loadCharacter(characterId);
  const { stats } = computeStats(updated);

  let hp = updated.currentHp;
  let mp = updated.currentMp;
  if (levels > 0 || heal === 'full') {
    hp = stats.maxHp;
    mp = stats.maxMp;
  } else if (typeof heal === 'number') {
    hp = Math.min(stats.maxHp, hp + heal);
  }
  hp = Math.min(hp, stats.maxHp);
  mp = Math.min(mp, stats.maxMp);

  await prisma.character.update({ where: { id: characterId }, data: { currentHp: hp, currentMp: mp } });

  return {
    levelsGained: levels,
    newLevel: progression.level,
    statPointsGained: progression.statPointsGained,
    skillPointsGained: progression.skillPointsGained,
    character: await loadCharacter(characterId),
  };
}

export async function allocateStats(characterId, allocations) {
  const character = await loadCharacter(characterId);
  const entries = Object.entries(allocations).filter(([, v]) => Number(v) > 0);

  let total = 0;
  for (const [stat, value] of entries) {
    if (!PRIMARY_STATS.includes(stat)) throw badRequest(`Stat inconnue: ${stat}`);
    total += Math.floor(Number(value));
  }
  if (total <= 0) throw badRequest('Aucun point à répartir.');
  if (total > character.statPoints) throw conflict('Points de caractéristique insuffisants.');

  const data = { statPoints: character.statPoints - total };
  for (const [stat, value] of entries) {
    data[stat] = character[stat] + Math.floor(Number(value));
  }

  await prisma.character.update({ where: { id: characterId }, data });

  // Investir en VIT/INT augmente les PV/PM max : on crédite le gain immédiatement.
  const before = computeStats(character).stats;
  const updated = await loadCharacter(characterId);
  const { stats } = computeStats(updated);
  await prisma.character.update({
    where: { id: characterId },
    data: {
      currentHp: Math.min(stats.maxHp, updated.currentHp + Math.max(0, stats.maxHp - before.maxHp)),
      currentMp: Math.min(stats.maxMp, updated.currentMp + Math.max(0, stats.maxMp - before.maxMp)),
    },
  });

  return loadCharacter(characterId);
}

export async function learnSkill(characterId, skillId) {
  const character = await loadCharacter(characterId);
  const skill = getSkill(skillId);
  if (!skill) throw badRequest('Compétence inconnue.');
  if (skill.classId && skill.classId !== character.classId) {
    throw forbiddenSkill(skill, character);
  }

  const known = new Set(character.learnedSkills.map((s) => s.skillId));
  if (known.has(skillId)) throw conflict('Compétence déjà apprise.');

  const missing = skill.requires.filter((req) => !known.has(req));
  if (missing.length > 0) {
    throw conflict(`Prérequis manquant : ${missing.map((m) => getSkill(m)?.name ?? m).join(', ')}.`);
  }
  if (character.skillPoints < skill.spCost) throw conflict('Points de compétence insuffisants.');

  await prisma.learnedSkill.create({ data: { characterId, skillId } });
  await prisma.character.update({
    where: { id: characterId },
    data: { skillPoints: character.skillPoints - skill.spCost },
  });

  return loadCharacter(characterId);
}

function forbiddenSkill(skill, character) {
  return conflict(`${skill.name} est réservée à une autre classe (${character.classId}).`);
}

/* ------------------------------------------------------------------ */
/*  État vital                                                         */
/* ------------------------------------------------------------------ */

export async function setVitals(characterId, hp, mp) {
  const character = await loadCharacter(characterId);
  const { stats } = computeStats(character);
  return prisma.character.update({
    where: { id: characterId },
    data: {
      currentHp: Math.max(0, Math.min(stats.maxHp, Math.round(hp))),
      currentMp: Math.max(0, Math.min(stats.maxMp, Math.round(mp))),
    },
  });
}

/** Repos à l'auberge : soin complet contre de l'or (gratuit au niveau 1-2). */
export async function rest(characterId) {
  const character = await loadCharacter(characterId);
  const { stats } = computeStats(character);
  const cost = character.level <= 2 ? 0 : character.level * 12;
  if (character.gold < cost) throw conflict(`Il faut ${cost} pièces pour se reposer.`);

  await prisma.character.update({
    where: { id: characterId },
    data: { gold: character.gold - cost, currentHp: stats.maxHp, currentMp: stats.maxMp },
  });
  return { cost, character: await loadCharacter(characterId) };
}

/** Après une défaite : réveil en ville, 50% des PV, perte d'or. */
export async function handleDefeat(characterId) {
  const character = await loadCharacter(characterId);
  const { stats } = computeStats(character);
  const lostGold = Math.floor(character.gold * 0.15);

  await prisma.character.update({
    where: { id: characterId },
    data: {
      currentHp: Math.max(1, Math.floor(stats.maxHp * 0.5)),
      currentMp: Math.floor(stats.maxMp * 0.5),
      gold: character.gold - lostGold,
      defeats: character.defeats + 1,
    },
  });
  return { lostGold, character: await loadCharacter(characterId) };
}

export async function unlockZone(characterId, zoneId) {
  const character = await loadCharacter(characterId);
  const unlocked = new Set(parseJson(character.unlocked, ['verdant_hollow']));
  if (unlocked.has(zoneId)) return character;
  unlocked.add(zoneId);
  return prisma.character.update({
    where: { id: characterId },
    data: { unlocked: JSON.stringify([...unlocked]) },
  });
}

export async function listCharacters(playerId) {
  const rows = await prisma.character.findMany({
    where: { playerId },
    include: INCLUDE,
    orderBy: { createdAt: 'asc' },
  });
  return rows.map(serializeCharacter);
}

export { CLASS_LIST, parseJson };
