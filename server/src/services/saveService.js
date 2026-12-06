import { prisma } from '../db/prisma.js';
import { loadCharacter, serializeCharacter } from './characterService.js';
import { badRequest, notFound } from '../utils/HttpError.js';

const MAX_SLOTS = 3;

/** Snapshot brut : tout ce qu'il faut pour reconstruire le personnage. */
function snapshot(character) {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    character: {
      id: character.id,
      name: character.name,
      classId: character.classId,
      level: character.level,
      xp: character.xp,
      gold: character.gold,
      statPoints: character.statPoints,
      skillPoints: character.skillPoints,
      str: character.str, agi: character.agi, int: character.int,
      vit: character.vit, luck: character.luck,
      currentHp: character.currentHp,
      currentMp: character.currentMp,
      zoneId: character.zoneId,
      unlocked: character.unlocked,
      victories: character.victories,
      defeats: character.defeats,
      chapterIndex: character.chapterIndex,
      nodeIndex: character.nodeIndex,
      storyFlags: character.storyFlags,
      completedChapters: character.completedChapters,
      storyComplete: character.storyComplete,
    },
    inventory: character.inventory.map((row) => ({
      itemId: row.itemId, quantity: row.quantity, equippedSlot: row.equippedSlot,
    })),
    skills: character.learnedSkills.map((row) => ({ skillId: row.skillId, rank: row.rank })),
  };
}

export async function saveGame(playerId, characterId, slot, label) {
  if (!Number.isInteger(slot) || slot < 1 || slot > MAX_SLOTS) {
    throw badRequest(`Emplacement invalide (1 à ${MAX_SLOTS}).`);
  }
  const character = await loadCharacter(characterId);
  if (character.playerId !== playerId) throw notFound('Personnage introuvable pour ce joueur.');

  const payload = snapshot(character);
  const finalLabel = label?.trim() || `${character.name} — Niv. ${character.level}`;

  const existing = await prisma.saveSlot.findFirst({ where: { playerId, slot } });
  if (existing) {
    return prisma.saveSlot.update({
      where: { id: existing.id },
      data: { label: finalLabel, payloadJson: JSON.stringify(payload) },
    });
  }
  return prisma.saveSlot.create({
    data: { playerId, slot, label: finalLabel, payloadJson: JSON.stringify(payload) },
  });
}

export async function listSaves(playerId) {
  const rows = await prisma.saveSlot.findMany({ where: { playerId }, orderBy: { slot: 'asc' } });
  return rows.map((row) => {
    const payload = JSON.parse(row.payloadJson);
    return {
      id: row.id,
      slot: row.slot,
      label: row.label,
      savedAt: payload.savedAt,
      updatedAt: row.updatedAt,
      character: {
        name: payload.character.name,
        classId: payload.character.classId,
        level: payload.character.level,
        chapterIndex: payload.character.chapterIndex,
        gold: payload.character.gold,
      },
    };
  });
}

/** Restaure une sauvegarde par-dessus le personnage d'origine. */
export async function loadGame(playerId, slot) {
  const row = await prisma.saveSlot.findFirst({ where: { playerId, slot } });
  if (!row) throw notFound('Aucune sauvegarde dans cet emplacement.');

  const payload = JSON.parse(row.payloadJson);
  const characterId = payload.character.id;

  const target = await prisma.character.findFirst({ where: { id: characterId, playerId } });
  if (!target) throw notFound('Le personnage de cette sauvegarde n’existe plus.');

  const { id, ...data } = payload.character;

  await prisma.$transaction([
    prisma.battle.deleteMany({ where: { characterId, status: 'active' } }),
    prisma.inventoryItem.deleteMany({ where: { characterId } }),
    prisma.learnedSkill.deleteMany({ where: { characterId } }),
    prisma.character.update({ where: { id: characterId }, data }),
    prisma.inventoryItem.createMany({
      data: payload.inventory.map((row2) => ({ ...row2, characterId })),
    }),
    prisma.learnedSkill.createMany({
      data: payload.skills.map((row2) => ({ ...row2, characterId })),
    }),
  ]);

  return serializeCharacter(await loadCharacter(characterId));
}

export async function deleteSave(playerId, slot) {
  const row = await prisma.saveSlot.findFirst({ where: { playerId, slot } });
  if (!row) throw notFound('Aucune sauvegarde dans cet emplacement.');
  await prisma.saveSlot.delete({ where: { id: row.id } });
  return { deleted: true, slot };
}

export { MAX_SLOTS };
