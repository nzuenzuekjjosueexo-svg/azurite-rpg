import { prisma } from '../db/prisma.js';
import {
  createBattleState,
  createPlayerCombatant,
  startBattle,
  submitAction,
  serializeBattle,
  collectRewards,
  playerOf,
} from '../domain/battleEngine.js';
import { createRng, makeSeed } from '../domain/rng.js';
import { rollEncounter } from '../domain/monsterFactory.js';
import { getZone } from '../data/zones.js';
import { getItem } from '../data/items.js';
import {
  loadCharacter,
  computeStats,
  grantRewards,
  setVitals,
  handleDefeat,
  parseJson,
} from './characterService.js';
import { consumeItem } from './inventoryService.js';
import { completeBattleNode, getCurrentBattleNode } from './storyService.js';
import { conflict, notFound } from '../utils/HttpError.js';

const LOG_LIMIT = 400;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function buildPlayerCombatant(character) {
  const { stats, classDef } = computeStats(character);
  return createPlayerCombatant({ character, stats, classDef });
}

function buildContext(character) {
  const knownSkills = new Set(character.learnedSkills.map((s) => s.skillId));
  const consumables = new Map();
  for (const row of character.inventory) {
    const item = getItem(row.itemId);
    if (item?.kind === 'consumable' && !row.equippedSlot) {
      consumables.set(item.id, (consumables.get(item.id) ?? 0) + row.quantity);
    }
  }
  return { knownSkills, consumables };
}

export async function getActiveBattle(characterId) {
  return prisma.battle.findFirst({
    where: { characterId, status: 'active' },
    orderBy: { createdAt: 'desc' },
  });
}

async function persist(battleId, state, events, extra = {}) {
  const previous = await prisma.battle.findUnique({ where: { id: battleId } });
  const log = [...parseJson(previous?.logJson ?? '[]', []), ...events].slice(-LOG_LIMIT);

  return prisma.battle.update({
    where: { id: battleId },
    data: {
      stateJson: JSON.stringify(state),
      logJson: JSON.stringify(log),
      status: state.status,
      turn: state.turn,
      ...extra,
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Démarrage                                                          */
/* ------------------------------------------------------------------ */

async function createBattleRow({ character, encounter, zoneId, origin, storyChapter = null, storyNode = null }) {
  const seed = makeSeed(`${origin}:${character.id}`);
  const player = buildPlayerCombatant(character);
  const state = createBattleState({ seed, player, encounter, zoneId, origin });

  const { state: started, events } = startBattle(state);

  const row = await prisma.battle.create({
    data: {
      characterId: character.id,
      zoneId,
      origin,
      storyChapter,
      storyNode,
      seed,
      status: started.status,
      turn: started.turn,
      stateJson: JSON.stringify(started),
      logJson: JSON.stringify(events.slice(-LOG_LIMIT)),
    },
  });

  return { battle: serializeBattle(started, row.id), events, battleId: row.id };
}

/** Rencontre aléatoire dans une zone débloquée. */
export async function startFreeBattle(characterId, zoneId) {
  const character = await loadCharacter(characterId);
  const zone = getZone(zoneId);
  if (!zone) throw notFound('Zone inconnue.');

  const unlocked = parseJson(character.unlocked, ['verdant_hollow']);
  if (!unlocked.includes(zoneId)) throw conflict('Zone non débloquée.');
  if (character.currentHp <= 0) throw conflict('Soignez-vous avant de repartir.');

  const existing = await getActiveBattle(characterId);
  if (existing) throw conflict('Un combat est déjà en cours.');

  const rng = createRng(makeSeed('encounter'));
  const encounter = rollEncounter(zoneId, rng, character.level);

  await prisma.character.update({ where: { id: characterId }, data: { zoneId } });
  return createBattleRow({ character, encounter, zoneId, origin: 'free' });
}

/** Combat imposé par le scénario (nœud battle ou boss). */
export async function startStoryBattle(characterId) {
  const character = await loadCharacter(characterId);
  if (character.currentHp <= 0) throw conflict('Soignez-vous avant de repartir.');

  const existing = await getActiveBattle(characterId);
  if (existing) throw conflict('Un combat est déjà en cours.');

  const { chapter, node, chapterIndex, nodeIndex } = await getCurrentBattleNode(characterId);

  return createBattleRow({
    character,
    encounter: node.encounter.monsters,
    zoneId: chapter.zoneId,
    origin: 'story',
    storyChapter: chapterIndex,
    storyNode: nodeIndex,
  });
}

/* ------------------------------------------------------------------ */
/*  Lecture                                                            */
/* ------------------------------------------------------------------ */

export async function getBattle(battleId, characterId) {
  const row = await prisma.battle.findFirst({ where: { id: battleId, characterId } });
  if (!row) throw notFound('Combat introuvable.');
  const state = JSON.parse(row.stateJson);
  return {
    battle: serializeBattle(state, row.id),
    log: parseJson(row.logJson, []),
    reward: row.rewardJson ? parseJson(row.rewardJson, null) : null,
  };
}

/* ------------------------------------------------------------------ */
/*  Action                                                             */
/* ------------------------------------------------------------------ */

export async function act(battleId, characterId, action) {
  const row = await prisma.battle.findFirst({ where: { id: battleId, characterId } });
  if (!row) throw notFound('Combat introuvable.');
  if (row.status !== 'active') throw conflict('Ce combat est terminé.');

  const character = await loadCharacter(characterId);
  const state = JSON.parse(row.stateJson);
  const context = buildContext(character);

  const { state: nextState, events, consumedItemId } = submitAction(state, action, context);

  if (consumedItemId) {
    await consumeItem(characterId, consumedItemId, 1);
  }

  await persist(battleId, nextState, events);

  let outcome = null;
  if (nextState.status !== 'active') {
    outcome = await finalize(battleId, nextState, characterId, row);
  } else {
    const player = playerOf(nextState);
    await setVitals(characterId, player.hp, player.mp);
  }

  return {
    battle: serializeBattle(nextState, battleId),
    events,
    outcome,
    character: await loadCharacter(characterId),
  };
}

/* ------------------------------------------------------------------ */
/*  Résolution de fin de combat                                        */
/* ------------------------------------------------------------------ */

async function finalize(battleId, state, characterId, row) {
  const player = playerOf(state);

  if (state.status === 'victory') {
    const character = await loadCharacter(characterId);
    const { stats } = computeStats(character);

    await setVitals(characterId, player.hp, player.mp);

    const loot = collectRewards(state, stats.primary.luck);
    const granted = await grantRewards(characterId, {
      xp: loot.xp,
      gold: loot.gold,
      items: loot.items,
    });

    await prisma.character.update({
      where: { id: characterId },
      data: { victories: { increment: 1 } },
    });

    let story = null;
    if (row.origin === 'story' && row.storyChapter !== null && row.storyNode !== null) {
      story = await completeBattleNode(characterId, row.storyChapter, row.storyNode);
    }

    const reward = {
      status: 'victory',
      xp: loot.xp,
      gold: loot.gold,
      items: loot.items.map((i) => ({ ...i, item: getItem(i.itemId) })),
      levelsGained: granted.levelsGained,
      newLevel: granted.newLevel,
      statPointsGained: granted.statPointsGained,
      skillPointsGained: granted.skillPointsGained,
      story,
    };
    await prisma.battle.update({
      where: { id: battleId },
      data: { rewardJson: JSON.stringify(reward) },
    });
    return reward;
  }

  if (state.status === 'defeat') {
    const { lostGold } = await handleDefeat(characterId);
    const reward = { status: 'defeat', lostGold };
    await prisma.battle.update({
      where: { id: battleId },
      data: { rewardJson: JSON.stringify(reward) },
    });
    return reward;
  }

  // Fuite
  await setVitals(characterId, player.hp, player.mp);
  const reward = { status: 'fled' };
  await prisma.battle.update({
    where: { id: battleId },
    data: { rewardJson: JSON.stringify(reward) },
  });
  return reward;
}

/** Abandonne un combat en cours (utile après un crash client). */
export async function forfeit(battleId, characterId) {
  const row = await prisma.battle.findFirst({ where: { id: battleId, characterId } });
  if (!row) throw notFound('Combat introuvable.');
  if (row.status !== 'active') return { status: row.status };

  const state = JSON.parse(row.stateJson);
  state.status = 'defeat';
  state.phase = 'ended';
  await persist(battleId, state, [{ type: 'battle_end', status: 'defeat', forfeited: true }]);
  const outcome = await finalize(battleId, state, characterId, row);
  return outcome;
}
