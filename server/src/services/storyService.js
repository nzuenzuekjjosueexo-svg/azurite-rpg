import { prisma } from '../db/prisma.js';
import { STORY, getChapter, getNode, CHAPTER_SUMMARIES } from '../data/story.js';
import { getItem } from '../data/items.js';
import { getMonster } from '../data/monsters.js';
import { grantRewards, loadCharacter, computeStats, unlockZone, parseJson } from './characterService.js';
import { badRequest, conflict, notFound } from '../utils/HttpError.js';

/* ------------------------------------------------------------------ */
/*  Navigation dans le graphe narratif                                 */
/* ------------------------------------------------------------------ */

/** Prochain index de nœud jouable, en sautant ceux dont la condition échoue. */
function nextPlayableIndex(chapter, fromIndex, flags) {
  let i = fromIndex + 1;
  while (i < chapter.nodes.length) {
    const node = chapter.nodes[i];
    if (!node.condition) return i;
    if (flags[node.condition.flag] === node.condition.equals) return i;
    i += 1;
  }
  return chapter.nodes.length;
}

/** Version du nœud envoyée au client : sans conditions ni résultats cachés. */
function sanitizeNode(node, chapter, chapterIndex, nodeIndex) {
  if (!node) return null;

  const base = {
    id: node.id,
    type: node.type,
    chapterIndex,
    nodeIndex,
    chapterTitle: chapter.title,
    chapterSubtitle: chapter.subtitle,
    accent: chapter.accent,
    text: node.text ?? null,
  };

  switch (node.type) {
    case 'dialogue':
      return { ...base, lines: node.lines };

    case 'choice':
      return {
        ...base,
        prompt: node.prompt,
        context: node.context ?? null,
        options: node.options.map((o) => ({ id: o.id, label: o.label, hint: o.hint ?? null })),
      };

    case 'battle':
    case 'boss':
      return {
        ...base,
        isBoss: node.type === 'boss',
        recommendedLevel: node.recommendedLevel ?? chapter.recommendedLevel,
        introLines: node.introLines ?? [],
        enemies: node.encounter.monsters.map((m) => {
          const monster = getMonster(m.id);
          return { id: m.id, level: m.level, name: monster?.name ?? m.id, icon: monster?.icon ?? '❓', element: monster?.element ?? 'neutral' };
        }),
      };

    case 'reward':
      return {
        ...base,
        gold: node.gold ?? 0,
        xp: node.xp ?? 0,
        items: (node.items ?? []).map((i) => ({ ...i, item: getItem(i.itemId) })),
      };

    case 'unlock':
      return { ...base, zoneId: node.zoneId };

    case 'chapter_end':
      return { ...base, final: Boolean(node.final) };

    default:
      return base;
  }
}

/* ------------------------------------------------------------------ */
/*  Lecture de l'état                                                  */
/* ------------------------------------------------------------------ */

export async function getStoryState(characterId) {
  const character = await loadCharacter(characterId);
  const flags = parseJson(character.storyFlags, {});
  const completed = parseJson(character.completedChapters, []);
  const chapter = getChapter(character.chapterIndex);

  if (character.storyComplete || !chapter) {
    return {
      complete: true,
      chapterIndex: character.chapterIndex,
      nodeIndex: character.nodeIndex,
      completedChapters: completed,
      chapters: CHAPTER_SUMMARIES,
      node: null,
      flags,
    };
  }

  const node = getNode(character.chapterIndex, character.nodeIndex);

  return {
    complete: false,
    chapterIndex: character.chapterIndex,
    nodeIndex: character.nodeIndex,
    completedChapters: completed,
    chapters: CHAPTER_SUMMARIES,
    chapter: {
      id: chapter.id,
      title: chapter.title,
      subtitle: chapter.subtitle,
      zoneId: chapter.zoneId,
      accent: chapter.accent,
      recommendedLevel: chapter.recommendedLevel,
      progress: character.nodeIndex,
      total: chapter.nodes.length,
    },
    node: sanitizeNode(node, chapter, character.chapterIndex, character.nodeIndex),
    flags,
  };
}

/* ------------------------------------------------------------------ */
/*  Application des effets                                             */
/* ------------------------------------------------------------------ */

async function applyOutcome(characterId, outcome = {}) {
  const applied = { text: outcome.text ?? null, xp: 0, gold: 0, items: [], levelsGained: 0 };

  if (outcome.flags && Object.keys(outcome.flags).length > 0) {
    const character = await loadCharacter(characterId);
    const flags = { ...parseJson(character.storyFlags, {}), ...outcome.flags };
    await prisma.character.update({
      where: { id: characterId },
      data: { storyFlags: JSON.stringify(flags) },
    });
  }

  const xp = outcome.xp ?? 0;
  const gold = outcome.gold ?? 0;
  const items = outcome.items ?? [];

  if (xp || gold || items.length > 0 || outcome.heal) {
    const result = await grantRewards(characterId, { xp, gold, items, heal: outcome.heal ?? null });
    applied.xp = xp;
    applied.gold = gold;
    applied.items = items.map((i) => ({ ...i, item: getItem(i.itemId) }));
    applied.levelsGained = result.levelsGained;
  }

  if (outcome.damage) {
    const character = await loadCharacter(characterId);
    const { stats } = computeStats(character);
    await prisma.character.update({
      where: { id: characterId },
      data: { currentHp: Math.max(1, Math.min(stats.maxHp, character.currentHp - outcome.damage)) },
    });
  }

  return applied;
}

/** Déplace le curseur narratif d'un nœud (en gérant la fin de chapitre). */
async function moveToNextNode(characterId) {
  const character = await loadCharacter(characterId);
  const chapter = getChapter(character.chapterIndex);
  if (!chapter) return;

  const flags = parseJson(character.storyFlags, {});
  const next = nextPlayableIndex(chapter, character.nodeIndex, flags);

  if (next < chapter.nodes.length) {
    await prisma.character.update({ where: { id: characterId }, data: { nodeIndex: next } });
    return;
  }

  // Sécurité : un chapitre sans chapter_end atteignable termine quand même.
  await closeChapter(characterId);
}

async function closeChapter(characterId) {
  const character = await loadCharacter(characterId);
  const chapter = getChapter(character.chapterIndex);
  if (!chapter) return;

  const completed = new Set(parseJson(character.completedChapters, []));
  completed.add(chapter.id);

  const isLast = character.chapterIndex >= STORY.length - 1;

  await prisma.character.update({
    where: { id: characterId },
    data: {
      completedChapters: JSON.stringify([...completed]),
      chapterIndex: isLast ? character.chapterIndex : character.chapterIndex + 1,
      nodeIndex: isLast ? character.nodeIndex : 0,
      storyComplete: isLast ? true : character.storyComplete,
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Actions du joueur                                                  */
/* ------------------------------------------------------------------ */

/** Valide un nœud non interactif (dialogue, récompense, déblocage, fin). */
export async function advance(characterId) {
  const character = await loadCharacter(characterId);
  if (character.storyComplete) throw conflict('La campagne est terminée.');

  const chapter = getChapter(character.chapterIndex);
  const node = getNode(character.chapterIndex, character.nodeIndex);
  if (!chapter || !node) throw notFound('Nœud narratif introuvable.');

  let applied = null;

  switch (node.type) {
    case 'dialogue':
      break;

    case 'reward':
      applied = await applyOutcome(characterId, {
        text: node.text, xp: node.xp, gold: node.gold, items: node.items, heal: node.heal,
      });
      break;

    case 'unlock':
      await unlockZone(characterId, node.zoneId);
      applied = { text: node.text, xp: 0, gold: 0, items: [], levelsGained: 0 };
      break;

    case 'chapter_end': {
      if (node.unlockZone) await unlockZone(characterId, node.unlockZone);
      if (node.reward) applied = await applyOutcome(characterId, node.reward);
      await closeChapter(characterId);
      return { applied, state: await getStoryState(characterId) };
    }

    case 'choice':
      throw conflict('Ce nœud attend un choix explicite.');

    case 'battle':
    case 'boss':
      throw conflict('Ce nœud attend la résolution d’un combat.');

    default:
      throw badRequest(`Type de nœud non géré: ${node.type}`);
  }

  await moveToNextNode(characterId);
  return { applied, state: await getStoryState(characterId) };
}

/** Applique un choix d'événement. */
export async function choose(characterId, optionId) {
  const character = await loadCharacter(characterId);
  const node = getNode(character.chapterIndex, character.nodeIndex);
  if (!node || node.type !== 'choice') throw conflict('Aucun choix en attente.');

  const option = node.options.find((o) => o.id === optionId);
  if (!option) throw badRequest('Option inconnue.');

  const applied = await applyOutcome(characterId, option.result);
  await moveToNextNode(characterId);

  return { applied, choice: { id: option.id, label: option.label }, state: await getStoryState(characterId) };
}

/**
 * Appelé par le service de combat après une victoire sur un nœud narratif.
 * Vérifie que le combat correspond bien au nœud courant avant d'avancer.
 */
export async function completeBattleNode(characterId, chapterIndex, nodeIndex) {
  const character = await loadCharacter(characterId);
  if (character.chapterIndex !== chapterIndex || character.nodeIndex !== nodeIndex) {
    return { applied: null, skipped: true };
  }

  const node = getNode(chapterIndex, nodeIndex);
  if (!node || (node.type !== 'battle' && node.type !== 'boss')) {
    return { applied: null, skipped: true };
  }

  const applied = await applyOutcome(characterId, node.onVictory ?? {});
  const victoryLines = node.victoryLines ?? [];
  await moveToNextNode(characterId);

  return { applied, victoryLines, skipped: false };
}

/** Renvoie le nœud de combat courant (utilisé pour démarrer le combat scénarisé). */
export async function getCurrentBattleNode(characterId) {
  const character = await loadCharacter(characterId);
  const chapter = getChapter(character.chapterIndex);
  const node = getNode(character.chapterIndex, character.nodeIndex);

  if (!chapter || !node || (node.type !== 'battle' && node.type !== 'boss')) {
    throw conflict('Aucun combat scénarisé en attente.');
  }
  return { chapter, node, chapterIndex: character.chapterIndex, nodeIndex: character.nodeIndex };
}
