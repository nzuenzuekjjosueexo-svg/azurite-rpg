import test from 'node:test';
import assert from 'node:assert/strict';

import { createRng } from '../src/domain/rng.js';
import { applyXp, xpToNext, elementMultiplier, computeDamage } from '../src/domain/formulas.js';
import { deriveStats, emptyBonus, applyStatusModifiers } from '../src/domain/stats.js';
import { createMonsterCombatant } from '../src/domain/monsterFactory.js';
import {
  createBattleState,
  createPlayerCombatant,
  startBattle,
  submitAction,
  playerOf,
  aliveOn,
  collectRewards,
  serializeBattle,
} from '../src/domain/battleEngine.js';
import { CLASSES } from '../src/data/classes.js';

/* ------------------------------------------------------------------ */
/*  Fixtures                                                           */
/* ------------------------------------------------------------------ */

function makePlayer(classId = 'vanguard', level = 12) {
  const classDef = CLASSES[classId];
  const primary = { ...classDef.base };
  for (const key of Object.keys(primary)) {
    primary[key] += (classDef.growth[key] ?? 0) * (level - 1);
  }
  const stats = deriveStats({ level, primary, bonus: emptyBonus(), element: classDef.element });
  const character = {
    id: 'char-test',
    name: 'Testeur',
    classId,
    level,
    currentHp: stats.maxHp,
    currentMp: stats.maxMp,
  };
  return createPlayerCombatant({ character, stats, classDef });
}

function makeBattle({ classId = 'vanguard', level = 12, encounter = [{ id: 'green_slime', level: 1 }], seed = 'test:fixed' } = {}) {
  const state = createBattleState({ seed, player: makePlayer(classId, level), encounter, zoneId: 'verdant_hollow' });
  return startBattle(state).state;
}

const CONTEXT = { knownSkills: new Set(['power_strike', 'guard_stance', 'ember']), consumables: new Map([['potion', 5]]) };

/* ------------------------------------------------------------------ */
/*  RNG                                                                */
/* ------------------------------------------------------------------ */

test('le RNG est déterministe pour une graine donnée', () => {
  const a = createRng('graine-42');
  const b = createRng('graine-42');
  const seqA = Array.from({ length: 20 }, () => a.next());
  const seqB = Array.from({ length: 20 }, () => b.next());
  assert.deepEqual(seqA, seqB);
});

test('le RNG reprend exactement à partir de son curseur', () => {
  const a = createRng('graine-42');
  for (let i = 0; i < 7; i += 1) a.next();
  const expected = Array.from({ length: 5 }, () => a.next());

  const resumed = createRng('graine-42', 7);
  const actual = Array.from({ length: 5 }, () => resumed.next());
  assert.deepEqual(actual, expected);
});

test('rng.int reste dans les bornes', () => {
  const rng = createRng('bornes');
  for (let i = 0; i < 500; i += 1) {
    const value = rng.int(3, 9);
    assert.ok(value >= 3 && value <= 9, `valeur hors bornes: ${value}`);
  }
});

/* ------------------------------------------------------------------ */
/*  Formules                                                           */
/* ------------------------------------------------------------------ */

test('la courbe d’XP est strictement croissante', () => {
  for (let level = 1; level < 39; level += 1) {
    assert.ok(xpToNext(level + 1) > xpToNext(level), `palier ${level} non croissant`);
  }
});

test('applyXp gère les montées de niveau multiples', () => {
  const result = applyXp({ level: 1, xp: 0 }, 100000);
  assert.ok(result.level > 5, 'devrait passer plusieurs niveaux');
  assert.equal(result.statPointsGained, result.levelsGained * 3);
  assert.equal(result.skillPointsGained, result.levelsGained);
  assert.ok(result.xp < xpToNext(result.level) || result.level === 40);
});

test('applyXp ne dépasse jamais le niveau maximum', () => {
  const result = applyXp({ level: 1, xp: 0 }, 99999999);
  assert.equal(result.level, 40);
  assert.equal(result.xp, 0);
});

test('la table des éléments est cohérente', () => {
  assert.equal(elementMultiplier('fire', 'wind'), 1.5);
  assert.equal(elementMultiplier('water', 'fire'), 1.5);
  assert.equal(elementMultiplier('fire', 'water'), 0.5);
  assert.equal(elementMultiplier('light', 'dark'), 1.6);
  assert.equal(elementMultiplier('neutral', 'dark'), 1);
});

test('les dégâts augmentent avec l’attaque et diminuent avec la défense', () => {
  const base = { atk: 100, mag: 100, critRate: 0, critDamage: 1.5, accuracy: 5, evasion: 0, element: 'neutral' };
  const weakDefender = { def: 10, res: 10, evasion: 0, element: 'neutral' };
  const strongDefender = { def: 300, res: 300, evasion: 0, element: 'neutral' };

  const soft = computeDamage({ attacker: base, defender: strongDefender, rng: createRng('d1'), power: 1 });
  const hard = computeDamage({ attacker: base, defender: weakDefender, rng: createRng('d1'), power: 1 });

  assert.ok(!soft.missed && !hard.missed);
  assert.ok(hard.damage > soft.damage * 2, 'la mitigation devrait être très visible');
});

test('les dégâts ne descendent jamais sous 1', () => {
  const attacker = { atk: 1, mag: 1, critRate: 0, critDamage: 1.5, accuracy: 5, evasion: 0, element: 'neutral' };
  const defender = { def: 100000, res: 100000, evasion: 0, element: 'neutral' };
  const result = computeDamage({ attacker, defender, rng: createRng('min'), power: 0.1 });
  assert.ok(result.damage >= 1);
});

/* ------------------------------------------------------------------ */
/*  Stats                                                              */
/* ------------------------------------------------------------------ */

test('les stats dérivées augmentent avec les stats primaires', () => {
  const low = deriveStats({ level: 5, primary: { str: 5, agi: 5, int: 5, vit: 5, luck: 5 }, bonus: emptyBonus() });
  const high = deriveStats({ level: 5, primary: { str: 15, agi: 15, int: 15, vit: 15, luck: 15 }, bonus: emptyBonus() });

  assert.ok(high.atk > low.atk);
  assert.ok(high.maxHp > low.maxHp);
  assert.ok(high.spd > low.spd);
  assert.ok(high.critRate > low.critRate);
});

test('les altérations modifient bien les stats et restent bornées', () => {
  const stats = deriveStats({ level: 10, primary: { str: 10, agi: 10, int: 10, vit: 10, luck: 10 }, bonus: emptyBonus() });
  const buffed = applyStatusModifiers(stats, [{ id: 'atk_up', duration: 3, stacks: 1 }]);
  const debuffed = applyStatusModifiers(stats, [{ id: 'atk_down', duration: 3, stacks: 1 }]);

  assert.ok(buffed.atk > stats.atk);
  assert.ok(debuffed.atk < stats.atk);
  assert.ok(buffed.critRate <= 0.75);
});

/* ------------------------------------------------------------------ */
/*  Monstres                                                           */
/* ------------------------------------------------------------------ */

test('un monstre de haut niveau est plus fort que sa version de base', () => {
  const low = createMonsterCombatant('green_slime', 1, 0);
  const high = createMonsterCombatant('green_slime', 15, 0);
  assert.ok(high.maxHp > low.maxHp);
  assert.ok(high.baseStats.atk > low.baseStats.atk);
});

/* ------------------------------------------------------------------ */
/*  Moteur de combat                                                   */
/* ------------------------------------------------------------------ */

test('le combat démarre en attente d’une action du joueur', () => {
  const state = makeBattle();
  assert.equal(state.status, 'active');
  assert.equal(state.phase, 'awaiting_input');
  assert.equal(state.activeId, 'p0');
});

test('une attaque inflige des dégâts et fait avancer le combat', () => {
  const state = makeBattle({ encounter: [{ id: 'archive_golem', level: 20 }] });
  const before = state.combatants[1].hp;
  const { state: after, events } = submitAction(state, { type: 'attack', targetId: 'e0' }, CONTEXT);

  const damageEvents = events.filter((e) => e.type === 'damage' && e.targetId === 'e0');
  const missed = events.some((e) => e.type === 'miss');
  assert.ok(damageEvents.length > 0 || missed, 'l’attaque doit produire un résultat');
  if (damageEvents.length > 0) assert.ok(after.combatants[1].hp < before);
});

test('une compétence non apprise est refusée', () => {
  const state = makeBattle();
  assert.throws(
    () => submitAction(state, { type: 'skill', skillId: 'supernova', targetId: 'e0' }, CONTEXT),
    /non apprise/i,
  );
});

test('une compétence consomme des PM', () => {
  const state = makeBattle({ encounter: [{ id: 'archive_golem', level: 20 }] });
  const player = playerOf(state);
  const mpBefore = player.mp;
  const { state: after } = submitAction(state, { type: 'skill', skillId: 'power_strike', targetId: 'e0' }, CONTEXT);
  assert.ok(playerOf(after).mp < mpBefore);
});

test('la défense augmente la défense effective et rend des PM', () => {
  const state = makeBattle({ encounter: [{ id: 'archive_golem', level: 25 }] });
  const player = playerOf(state);
  player.mp = 1;
  const { state: after } = submitAction(state, { type: 'defend' }, CONTEXT);
  assert.ok(playerOf(after).mp > 1);
});

test('un objet utilisé en combat soigne et est marqué comme consommé', () => {
  const state = makeBattle({ encounter: [{ id: 'archive_golem', level: 25 }] });
  const player = playerOf(state);
  player.hp = 20;
  const { state: after, consumedItemId } = submitAction(state, { type: 'item', itemId: 'potion' }, CONTEXT);
  assert.equal(consumedItemId, 'potion');
  assert.ok(playerOf(after).hp > 20);
});

test('un objet absent de l’inventaire est refusé', () => {
  const state = makeBattle();
  assert.throws(
    () => submitAction(state, { type: 'item', itemId: 'elixir' }, CONTEXT),
    /inventaire/i,
  );
});

test('on ne peut pas fuir un boss', () => {
  const state = makeBattle({ encounter: [{ id: 'boss_bramble_king', level: 6 }] });
  const { state: after, events } = submitAction(state, { type: 'flee' }, CONTEXT);
  const flee = events.find((e) => e.type === 'flee');
  assert.equal(flee.success, false);
  assert.equal(after.status, 'active');
});

test('un combat gagnable se termine par une victoire et un butin', () => {
  let state = makeBattle({ classId: 'vanguard', level: 20, encounter: [{ id: 'green_slime', level: 1 }] });

  let guard = 0;
  while (state.status === 'active' && guard < 100) {
    guard += 1;
    const target = aliveOn(state, 'enemy')[0];
    if (!target) break;
    state = submitAction(state, { type: 'attack', targetId: target.id }, CONTEXT).state;
  }

  assert.equal(state.status, 'victory');
  const rewards = collectRewards(state, 10);
  assert.ok(rewards.xp > 0);
  assert.ok(rewards.gold > 0);
});

test('un combat perdu d’avance se termine par une défaite', () => {
  let state = makeBattle({
    classId: 'pyromancer',
    level: 1,
    encounter: [{ id: 'boss_azure_echo', level: 30 }],
  });

  let guard = 0;
  while (state.status === 'active' && guard < 200) {
    guard += 1;
    state = submitAction(state, { type: 'attack', targetId: 'e0' }, CONTEXT).state;
  }

  assert.equal(state.status, 'defeat');
  assert.equal(playerOf(state).hp, 0);
});

test('jouer après la fin du combat est refusé', () => {
  let state = makeBattle({ classId: 'vanguard', level: 25, encounter: [{ id: 'hollow_rat', level: 1 }] });
  let guard = 0;
  while (state.status === 'active' && guard < 50) {
    guard += 1;
    state = submitAction(state, { type: 'attack', targetId: 'e0' }, CONTEXT).state;
  }
  assert.equal(state.status, 'victory');
  assert.throws(() => submitAction(state, { type: 'attack', targetId: 'e0' }, CONTEXT), /terminé/i);
});

test('le combat est rejouable à l’identique avec la même graine', () => {
  const run = () => {
    let state = makeBattle({ classId: 'shade', level: 10, encounter: [{ id: 'grey_wolf', level: 8 }], seed: 'replay:1' });
    let guard = 0;
    while (state.status === 'active' && guard < 60) {
      guard += 1;
      state = submitAction(state, { type: 'attack', targetId: 'e0' }, CONTEXT).state;
    }
    return { status: state.status, hp: playerOf(state).hp, turn: state.turn };
  };
  assert.deepEqual(run(), run());
});

test('la sérialisation expose un état exploitable par le client', () => {
  const state = makeBattle();
  const view = serializeBattle(state, 'battle-1');
  assert.equal(view.id, 'battle-1');
  assert.ok(Array.isArray(view.order));
  assert.ok(view.combatants.every((c) => typeof c.hp === 'number' && typeof c.maxHp === 'number'));
  assert.ok(view.combatants.some((c) => c.side === 'player'));
  assert.ok(view.combatants.some((c) => c.side === 'enemy'));
});
