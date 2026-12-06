import { createRng } from './rng.js';
import {
  ATB_THRESHOLD,
  computeDamage,
  computeHeal,
  computeTick,
  fleeChance,
} from './formulas.js';
import { applyStatusModifiers } from './stats.js';
import { getStatus } from '../data/statuses.js';
import { getSkill } from '../data/skills.js';
import { getItem } from '../data/items.js';
import { createMonsterCombatant, rollLoot } from './monsterFactory.js';

/**
 * Moteur de combat tour par tour, autoritaire et déterministe.
 *
 * Principes :
 *  1. Le client n'envoie qu'une INTENTION ("j'utilise la compétence X sur Y").
 *     Tout le calcul se fait ici, côté serveur.
 *  2. L'état complet est sérialisable : il est stocké en base après chaque
 *     action, ce qui permet de reprendre un combat après un refresh.
 *  3. L'aléatoire vient d'un RNG seedé dont on persiste le curseur : deux
 *     exécutions avec la même graine et les mêmes actions donnent le même
 *     résultat, à la valeur près.
 *
 * Ordre des tours : jauge d'action (ATB). Chaque combattant accumule sa
 * vitesse ; au seuil (1000) il agit et le seuil lui est retranché. Un
 * personnage deux fois plus rapide joue donc réellement deux fois plus.
 */

const MAX_RESOLUTION_STEPS = 400;

/* ------------------------------------------------------------------ */
/*  Construction                                                       */
/* ------------------------------------------------------------------ */

/**
 * @param {object} params
 * @param {string} params.seed
 * @param {object} params.player  combattant joueur déjà construit
 * @param {Array<{id:string, level:number}>} params.encounter
 * @param {string} params.zoneId
 */
export function createBattleState({ seed, player, encounter, zoneId, origin = 'free' }) {
  const enemies = encounter.map((entry, index) =>
    createMonsterCombatant(entry.id, entry.level, index),
  );

  return {
    version: 1,
    seed,
    rngCursor: 0,
    zoneId,
    origin,
    turn: 0,
    status: 'active',
    phase: 'awaiting_input',
    activeId: null,
    combatants: [player, ...enemies],
    pendingLoot: [],
    totals: { xp: 0, gold: 0 },
  };
}

/**
 * Construit le combattant joueur à partir d'un personnage et de ses stats.
 */
export function createPlayerCombatant({ character, stats, classDef }) {
  return {
    id: 'p0',
    side: 'player',
    characterId: character.id,
    name: character.name,
    icon: classDef?.icon ?? '🧝',
    classId: character.classId,
    element: classDef?.element ?? 'neutral',
    level: character.level,
    isBoss: false,
    baseStats: stats,
    hp: Math.min(character.currentHp, stats.maxHp),
    mp: Math.min(character.currentMp, stats.maxMp),
    maxHp: stats.maxHp,
    maxMp: stats.maxMp,
    atb: 0,
    alive: character.currentHp > 0,
    defending: false,
    statuses: [],
    cooldowns: {},
    moves: [],
    rewards: { xp: 0, gold: 0 },
    loot: [],
  };
}

/* ------------------------------------------------------------------ */
/*  Accès et helpers                                                   */
/* ------------------------------------------------------------------ */

export const findCombatant = (state, id) => state.combatants.find((c) => c.id === id) ?? null;
export const playerOf = (state) => state.combatants.find((c) => c.side === 'player');
export const enemiesOf = (state) => state.combatants.filter((c) => c.side === 'enemy');
export const aliveOn = (state, side) => state.combatants.filter((c) => c.side === side && c.alive);

/** Stats réellement utilisées : base + altérations + posture défensive. */
export function effectiveStats(combatant) {
  const stats = applyStatusModifiers(combatant.baseStats, combatant.statuses);
  if (combatant.defending) {
    return { ...stats, def: stats.def * 1.6, res: stats.res * 1.6 };
  }
  return stats;
}

function isNegativeStatus(def) {
  if (!def) return false;
  if (def.kind === 'dot' || def.kind === 'control') return true;
  if (def.kind === 'mod') return Object.values(def.modifiers ?? {}).some((v) => v < 0);
  return false;
}

function hasControl(combatant, blocks) {
  return combatant.statuses.some((s) => {
    const def = getStatus(s.id);
    return def?.kind === 'control' && (def.blocks === 'all' || def.blocks === blocks);
  });
}

/* ------------------------------------------------------------------ */
/*  Altérations d'état                                                 */
/* ------------------------------------------------------------------ */

function applyStatus(target, { status, duration, chance = 1 }, rng, events, sourceId) {
  const def = getStatus(status);
  if (!def || !target.alive) return;
  if (!rng.chance(chance)) {
    events.push({ type: 'status_resisted', targetId: target.id, status });
    return;
  }

  const existing = target.statuses.find((s) => s.id === status);
  const finalDuration = duration ?? def.defaultDuration;

  if (existing) {
    existing.duration = Math.max(existing.duration, finalDuration);
    existing.stacks = Math.min(def.stacksMax ?? 1, (existing.stacks ?? 1) + 1);
    events.push({ type: 'status_stacked', targetId: target.id, status, stacks: existing.stacks, sourceId });
  } else {
    target.statuses.push({ id: status, duration: finalDuration, stacks: 1 });
    events.push({ type: 'status_applied', targetId: target.id, status, duration: finalDuration, sourceId });
  }
}

function cleanseNegative(target, count, events) {
  let removed = 0;
  for (let i = target.statuses.length - 1; i >= 0 && removed < count; i -= 1) {
    const def = getStatus(target.statuses[i].id);
    if (isNegativeStatus(def)) {
      events.push({ type: 'status_cleansed', targetId: target.id, status: target.statuses[i].id });
      target.statuses.splice(i, 1);
      removed += 1;
    }
  }
  return removed;
}

/* ------------------------------------------------------------------ */
/*  Application des dégâts / soins                                     */
/* ------------------------------------------------------------------ */

function dealDamage(state, target, amount, events, meta = {}) {
  const applied = Math.max(0, Math.round(amount));
  target.hp = Math.max(0, target.hp - applied);
  events.push({ type: 'damage', targetId: target.id, amount: applied, ...meta });

  if (target.hp === 0 && target.alive) {
    target.alive = false;
    target.statuses = [];
    target.atb = 0;
    events.push({ type: 'down', targetId: target.id, name: target.name });
  }
  return applied;
}

function healTarget(target, amount, events, meta = {}) {
  if (!target.alive) return 0;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + Math.round(amount));
  const healed = target.hp - before;
  events.push({ type: 'heal', targetId: target.id, amount: healed, ...meta });
  return healed;
}

function restoreMp(target, amount, events) {
  const before = target.mp;
  target.mp = Math.min(target.maxMp, target.mp + Math.round(amount));
  const restored = target.mp - before;
  if (restored > 0) events.push({ type: 'mp', targetId: target.id, amount: restored });
  return restored;
}

/* ------------------------------------------------------------------ */
/*  Résolution d'une capacité                                          */
/* ------------------------------------------------------------------ */

function resolveTargets(state, actor, ability, explicitTargetId) {
  const oppositeSide = actor.side === 'player' ? 'enemy' : 'player';

  if (ability.target === 'self') return [actor];
  if (ability.target === 'all_enemies') return aliveOn(state, oppositeSide);

  const explicit = explicitTargetId ? findCombatant(state, explicitTargetId) : null;
  if (explicit && explicit.alive && explicit.side === oppositeSide) return [explicit];

  const fallback = aliveOn(state, oppositeSide)[0];
  return fallback ? [fallback] : [];
}

function resolveAbility(state, actor, ability, explicitTargetId, events, rng) {
  const targets = resolveTargets(state, actor, ability, explicitTargetId);
  const actorStats = effectiveStats(actor);

  events.push({
    type: 'action',
    actorId: actor.id,
    actorName: actor.name,
    abilityId: ability.id,
    abilityName: ability.name,
    abilityIcon: ability.icon ?? '✨',
    abilityType: ability.type,
    targetIds: targets.map((t) => t.id),
  });

  if (ability.mpCost > 0) {
    actor.mp = Math.max(0, actor.mp - ability.mpCost);
    events.push({ type: 'mp', targetId: actor.id, amount: -ability.mpCost });
  }

  for (const target of targets) {
    if (!target.alive && ability.target !== 'self') continue;

    if (ability.type === 'heal' && ability.power > 0) {
      healTarget(target, computeHeal({ caster: actorStats, power: ability.power, rng }), events, {
        sourceId: actor.id,
        abilityId: ability.id,
      });
    } else if ((ability.type === 'physical' || ability.type === 'magical') && ability.power > 0) {
      const hits = Math.max(1, ability.hits ?? 1);
      for (let h = 0; h < hits; h += 1) {
        if (!target.alive) break;
        const result = computeDamage({
          attacker: actorStats,
          defender: effectiveStats(target),
          power: ability.power,
          type: ability.type,
          element: ability.element ?? 'neutral',
          rng,
          ignoreDefenseRatio: ability.ignoreDefenseRatio ?? 0,
        });

        if (result.missed) {
          events.push({ type: 'miss', actorId: actor.id, targetId: target.id });
          continue;
        }
        dealDamage(state, target, result.damage, events, {
          sourceId: actor.id,
          crit: result.crit,
          effectiveness: result.effectiveness,
          element: ability.element ?? 'neutral',
          abilityId: ability.id,
        });
      }
    }

    if (ability.cleanse > 0) cleanseNegative(target, ability.cleanse, events);

    if (target.alive) {
      for (const effect of ability.effects ?? []) {
        applyStatus(target, effect, rng, events, actor.id);
      }
    }
  }

  for (const effect of ability.self ?? []) {
    applyStatus(actor, effect, rng, events, actor.id);
  }

  if (ability.cooldown > 0) {
    actor.cooldowns[ability.id] = ability.cooldown;
  }
}

/* ------------------------------------------------------------------ */
/*  Attaque de base                                                    */
/* ------------------------------------------------------------------ */

export const BASIC_ATTACK = {
  id: 'basic_attack',
  name: 'Attaque',
  icon: '⚔️',
  type: 'physical',
  target: 'enemy',
  element: 'neutral',
  power: 1,
  hits: 1,
  mpCost: 0,
  effects: [],
  self: [],
  cleanse: 0,
  cooldown: 0,
};

/* ------------------------------------------------------------------ */
/*  Début / fin de tour                                                */
/* ------------------------------------------------------------------ */

function startTurn(state, actor, events, rng) {
  state.turn += 1;
  actor.defending = false;

  for (const key of Object.keys(actor.cooldowns)) {
    actor.cooldowns[key] = Math.max(0, actor.cooldowns[key] - 1);
    if (actor.cooldowns[key] === 0) delete actor.cooldowns[key];
  }

  events.push({ type: 'turn_start', actorId: actor.id, actorName: actor.name, turn: state.turn });

  if (hasControl(actor, 'all')) {
    events.push({ type: 'stunned', actorId: actor.id, actorName: actor.name });
    return false; // le tour est perdu
  }
  return true;
}

function endTurn(state, actor, events) {
  // DoT / HoT
  for (const active of [...actor.statuses]) {
    const def = getStatus(active.id);
    if (!def) continue;
    if (def.kind === 'dot' && actor.alive) {
      const amount = computeTick(actor.maxHp, def.potency, active.stacks ?? 1);
      dealDamage(state, actor, amount, events, { statusTick: active.id, element: def.element });
    } else if (def.kind === 'hot' && actor.alive) {
      const amount = computeTick(actor.maxHp, def.potency, active.stacks ?? 1);
      healTarget(actor, amount, events, { statusTick: active.id });
    }
  }

  // Décrément des durées
  actor.statuses = actor.statuses.filter((active) => {
    active.duration -= 1;
    if (active.duration <= 0) {
      events.push({ type: 'status_expired', targetId: actor.id, status: active.id });
      return false;
    }
    return true;
  });

  actor.atb -= ATB_THRESHOLD;
  if (actor.atb < 0) actor.atb = 0;
}

/* ------------------------------------------------------------------ */
/*  Ordre d'action (ATB)                                               */
/* ------------------------------------------------------------------ */

function advanceToNextActor(state) {
  const combatants = state.combatants.filter((c) => c.alive);
  if (combatants.length === 0) return null;

  let ready = combatants.filter((c) => c.atb >= ATB_THRESHOLD);
  let guard = 0;
  while (ready.length === 0 && guard < 10000) {
    guard += 1;
    let minTicks = Infinity;
    for (const c of combatants) {
      const spd = Math.max(1, effectiveStats(c).spd);
      minTicks = Math.min(minTicks, (ATB_THRESHOLD - c.atb) / spd);
    }
    if (!Number.isFinite(minTicks) || minTicks <= 0) minTicks = 1;
    for (const c of combatants) {
      c.atb += Math.max(1, effectiveStats(c).spd) * minTicks;
    }
    ready = combatants.filter((c) => c.atb >= ATB_THRESHOLD);
  }

  ready.sort((a, b) => {
    const diff = b.atb - a.atb;
    if (Math.abs(diff) > 0.0001) return diff;
    return effectiveStats(b).spd - effectiveStats(a).spd;
  });
  return ready[0] ?? null;
}

/** Aperçu de l'ordre des prochains tours (affichage client, sans effet de bord). */
export function previewTurnOrder(state, count = 6) {
  const clones = state.combatants
    .filter((c) => c.alive)
    .map((c) => ({ id: c.id, name: c.name, icon: c.icon, side: c.side, atb: c.atb, spd: Math.max(1, effectiveStats(c).spd) }));

  const order = [];
  let guard = 0;
  while (order.length < count && guard < 5000) {
    guard += 1;
    let ready = clones.filter((c) => c.atb >= ATB_THRESHOLD);
    if (ready.length === 0) {
      let minTicks = Infinity;
      for (const c of clones) minTicks = Math.min(minTicks, (ATB_THRESHOLD - c.atb) / c.spd);
      if (!Number.isFinite(minTicks) || minTicks <= 0) break;
      for (const c of clones) c.atb += c.spd * minTicks;
      ready = clones.filter((c) => c.atb >= ATB_THRESHOLD);
    }
    ready.sort((a, b) => b.atb - a.atb || b.spd - a.spd);
    const next = ready[0];
    if (!next) break;
    order.push({ id: next.id, name: next.name, icon: next.icon, side: next.side });
    next.atb -= ATB_THRESHOLD;
  }
  return order;
}

/* ------------------------------------------------------------------ */
/*  IA des monstres                                                    */
/* ------------------------------------------------------------------ */

function chooseMonsterMove(actor, state, rng) {
  const hpRatio = actor.hp / actor.maxHp;
  const silenced = hasControl(actor, 'skills');

  const candidates = (actor.moves ?? []).filter((move) => {
    if ((actor.cooldowns[move.id] ?? 0) > 0) return false;
    if (silenced && move.id !== 'strike') return false;
    if (move.target === 'self' && (move.self ?? []).length > 0 && (move.cleanse ?? 0) === 0) {
      const allActive = move.self.every((e) => actor.statuses.some((s) => s.id === e.status));
      if (allActive) return false;
    }
    return true;
  });

  const pool = candidates.length > 0 ? candidates : [actor.moves?.[0] ?? BASIC_ATTACK];

  const weighted = pool.map((move) => {
    let weight = move.weight ?? 5;
    if (actor.ai === 'caster' && move.type === 'magical') weight *= 1.4;
    if (actor.ai === 'trickster' && (move.effects ?? []).length > 0) weight *= 1.5;
    if (actor.ai === 'boss' && hpRatio < 0.35 && ((move.cleanse ?? 0) > 0 || (move.self ?? []).length > 0)) {
      weight *= 3;
    }
    return { move, weight: Math.max(0.1, weight) };
  });

  const total = weighted.reduce((sum, w) => sum + w.weight, 0);
  let roll = rng.float(0, total);
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return entry.move;
  }
  return weighted[weighted.length - 1].move;
}

function pickEnemyTarget(state, rng) {
  const targets = aliveOn(state, 'player');
  return targets.length > 0 ? rng.pick(targets) : null;
}

/* ------------------------------------------------------------------ */
/*  Boucle principale                                                  */
/* ------------------------------------------------------------------ */

function checkEnd(state, events) {
  const playersAlive = aliveOn(state, 'player').length > 0;
  const enemiesAlive = aliveOn(state, 'enemy').length > 0;

  if (!enemiesAlive) {
    state.status = 'victory';
    state.phase = 'ended';
    events.push({ type: 'battle_end', status: 'victory' });
    return true;
  }
  if (!playersAlive) {
    state.status = 'defeat';
    state.phase = 'ended';
    events.push({ type: 'battle_end', status: 'defeat' });
    return true;
  }
  return false;
}

/**
 * Fait tourner le combat jusqu'à ce que ce soit au joueur de jouer,
 * ou que le combat se termine.
 */
function runUntilPlayerTurn(state, events, rng) {
  let steps = 0;
  while (state.status === 'active' && steps < MAX_RESOLUTION_STEPS) {
    steps += 1;

    const actor = advanceToNextActor(state);
    if (!actor) break;

    if (actor.side === 'player') {
      const canAct = startTurn(state, actor, events, rng);
      if (!canAct) {
        endTurn(state, actor, events);
        if (checkEnd(state, events)) break;
        continue;
      }
      state.activeId = actor.id;
      state.phase = 'awaiting_input';
      return;
    }

    const canAct = startTurn(state, actor, events, rng);
    if (canAct) {
      const move = chooseMonsterMove(actor, state, rng);
      const target = move.target === 'self' ? actor : pickEnemyTarget(state, rng);
      resolveAbility(state, actor, move, target?.id, events, rng);
    }
    endTurn(state, actor, events);
    if (checkEnd(state, events)) break;
  }

  if (state.status !== 'active') state.phase = 'ended';
}

/* ------------------------------------------------------------------ */
/*  API publique                                                       */
/* ------------------------------------------------------------------ */

/** Démarre le combat : renvoie l'état prêt pour la première action du joueur. */
export function startBattle(state) {
  const rng = createRng(state.seed, state.rngCursor);
  const events = [{ type: 'battle_start', zoneId: state.zoneId }];
  runUntilPlayerTurn(state, events, rng);
  state.rngCursor = rng.cursor;
  return { state, events };
}

/**
 * Applique l'action du joueur puis déroule les tours ennemis.
 *
 * @param {object} state
 * @param {{type:string, skillId?:string, itemId?:string, targetId?:string}} action
 * @param {{knownSkills:Set<string>, consumables:Map<string, number>}} context
 * @returns {{state:object, events:Array, consumedItemId:string|null}}
 */
export function submitAction(state, action, context = {}) {
  if (state.status !== 'active') {
    throw Object.assign(new Error('Ce combat est terminé.'), { status: 409 });
  }
  const player = playerOf(state);
  if (!player || !player.alive) {
    throw Object.assign(new Error('Le personnage est hors de combat.'), { status: 409 });
  }
  if (state.phase !== 'awaiting_input' || state.activeId !== player.id) {
    throw Object.assign(new Error('Ce n’est pas votre tour.'), { status: 409 });
  }

  const rng = createRng(state.seed, state.rngCursor);
  const events = [];
  let consumedItemId = null;

  switch (action.type) {
    case 'attack': {
      resolveAbility(state, player, BASIC_ATTACK, action.targetId, events, rng);
      break;
    }

    case 'skill': {
      const skill = getSkill(action.skillId);
      if (!skill) throw Object.assign(new Error('Compétence inconnue.'), { status: 400 });
      const known = context.knownSkills ?? new Set();
      if (!known.has(skill.id)) {
        throw Object.assign(new Error('Compétence non apprise.'), { status: 403 });
      }
      if (hasControl(player, 'skills')) {
        throw Object.assign(new Error('Vous êtes réduit au silence.'), { status: 409 });
      }
      if (player.mp < skill.mpCost) {
        throw Object.assign(new Error('PM insuffisants.'), { status: 409 });
      }
      resolveAbility(state, player, skill, action.targetId, events, rng);
      break;
    }

    case 'item': {
      const item = getItem(action.itemId);
      if (!item || item.kind !== 'consumable') {
        throw Object.assign(new Error('Objet inutilisable en combat.'), { status: 400 });
      }
      const stock = context.consumables?.get(item.id) ?? 0;
      if (stock <= 0) throw Object.assign(new Error('Objet absent de l’inventaire.'), { status: 409 });

      events.push({
        type: 'action',
        actorId: player.id,
        actorName: player.name,
        abilityId: item.id,
        abilityName: item.name,
        abilityIcon: item.icon,
        abilityType: 'item',
        targetIds: [player.id],
      });

      const effect = item.effect ?? {};
      if (effect.hp) healTarget(player, effect.hp, events, { abilityId: item.id });
      if (effect.mp) restoreMp(player, effect.mp, events);
      if (effect.cleanse) cleanseNegative(player, effect.cleanse, events);
      for (const status of effect.statuses ?? []) {
        applyStatus(player, { ...status, chance: 1 }, rng, events, player.id);
      }
      consumedItemId = item.id;
      break;
    }

    case 'defend': {
      player.defending = true;
      restoreMp(player, Math.round(player.maxMp * 0.08), events);
      events.push({
        type: 'action',
        actorId: player.id,
        actorName: player.name,
        abilityId: 'defend',
        abilityName: 'Défense',
        abilityIcon: '🛡️',
        abilityType: 'support',
        targetIds: [player.id],
      });
      break;
    }

    case 'flee': {
      const enemies = aliveOn(state, 'enemy');
      const boss = enemies.some((e) => e.isBoss);
      const fastest = Math.max(...enemies.map((e) => effectiveStats(e).spd), 1);
      const chance = boss ? 0 : fleeChance(effectiveStats(player).spd, fastest);
      const success = chance > 0 && rng.chance(chance);
      events.push({ type: 'flee', success, boss });
      if (success) {
        state.status = 'fled';
        state.phase = 'ended';
        events.push({ type: 'battle_end', status: 'fled' });
        state.rngCursor = rng.cursor;
        return { state, events, consumedItemId };
      }
      break;
    }

    default:
      throw Object.assign(new Error(`Action inconnue: ${action.type}`), { status: 400 });
  }

  if (!checkEnd(state, events)) {
    endTurn(state, player, events);
    if (!checkEnd(state, events)) {
      state.activeId = null;
      runUntilPlayerTurn(state, events, rng);
    }
  }

  state.rngCursor = rng.cursor;
  return { state, events, consumedItemId };
}

/** Calcule le butin total d'une victoire (XP, or, objets). */
export function collectRewards(state, luck = 0) {
  const rng = createRng(`${state.seed}:loot`, 0);
  let xp = 0;
  let gold = 0;
  const items = [];

  for (const enemy of enemiesOf(state)) {
    if (enemy.alive) continue;
    xp += enemy.rewards?.xp ?? 0;
    gold += enemy.rewards?.gold ?? 0;
    items.push(...rollLoot(enemy, rng, luck));
  }

  // Fusion des piles identiques
  const merged = new Map();
  for (const drop of items) {
    merged.set(drop.itemId, (merged.get(drop.itemId) ?? 0) + drop.quantity);
  }

  return {
    xp,
    gold,
    items: [...merged.entries()].map(([itemId, quantity]) => ({ itemId, quantity })),
  };
}

/** Vue publique de l'état, envoyée au client. */
export function serializeBattle(state, battleId) {
  return {
    id: battleId,
    zoneId: state.zoneId,
    origin: state.origin,
    turn: state.turn,
    status: state.status,
    phase: state.phase,
    activeId: state.activeId,
    order: previewTurnOrder(state, 6),
    combatants: state.combatants.map((c) => {
      const stats = effectiveStats(c);
      return {
        id: c.id,
        side: c.side,
        name: c.name,
        icon: c.icon,
        element: c.element,
        level: c.level,
        isBoss: c.isBoss,
        hp: c.hp,
        maxHp: c.maxHp,
        mp: c.mp,
        maxMp: c.maxMp,
        alive: c.alive,
        defending: c.defending,
        statuses: c.statuses.map((s) => ({ ...s, ...getStatus(s.id) })),
        stats: {
          atk: stats.atk, mag: stats.mag, def: stats.def, res: stats.res, spd: stats.spd,
          critRate: Math.round(stats.critRate * 1000) / 10,
          evasion: Math.round(stats.evasion * 1000) / 10,
        },
      };
    }),
  };
}
