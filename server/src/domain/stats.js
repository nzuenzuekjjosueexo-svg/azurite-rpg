import { clamp } from './formulas.js';
import { getStatus } from '../data/statuses.js';

/**
 * Stats primaires investies par le joueur.
 *  str  : puissance physique
 *  agi  : vitesse, esquive, précision
 *  int  : puissance magique, PM
 *  vit  : PV, défense
 *  luck : critique, butin
 */
export const PRIMARY_STATS = ['str', 'agi', 'int', 'vit', 'luck'];

export const PRIMARY_LABELS = {
  str: 'Force',
  agi: 'Agilité',
  int: 'Intelligence',
  vit: 'Vitalité',
  luck: 'Chance',
};

const EMPTY_BONUS = {
  str: 0, agi: 0, int: 0, vit: 0, luck: 0,
  maxHp: 0, maxMp: 0, atk: 0, mag: 0, def: 0, res: 0, spd: 0,
  critRate: 0, critDamage: 0, evasion: 0, accuracy: 0,
};

export function emptyBonus() {
  return { ...EMPTY_BONUS };
}

/** Fusionne une liste de bonus d'équipement. */
export function mergeBonuses(list = []) {
  const out = emptyBonus();
  for (const bonus of list) {
    if (!bonus) continue;
    for (const key of Object.keys(out)) {
      out[key] += Number(bonus[key] ?? 0);
    }
  }
  return out;
}

/**
 * Calcule les stats dérivées (celles réellement utilisées en combat).
 * @param {{level:number, primary:object, bonus?:object, element?:string}} input
 */
export function deriveStats({ level = 1, primary, bonus = emptyBonus(), element = 'neutral' }) {
  const str = primary.str + bonus.str;
  const agi = primary.agi + bonus.agi;
  const int = primary.int + bonus.int;
  const vit = primary.vit + bonus.vit;
  const luck = primary.luck + bonus.luck;

  return {
    element,
    level,
    primary: { str, agi, int, vit, luck },
    maxHp: Math.round(45 + vit * 9 + level * 7 + bonus.maxHp),
    maxMp: Math.round(18 + int * 4 + level * 3 + bonus.maxMp),
    atk: round1(6 + str * 2.2 + level * 0.8 + bonus.atk),
    mag: round1(6 + int * 2.2 + level * 0.8 + bonus.mag),
    def: round1(4 + vit * 1.6 + str * 0.4 + level * 0.6 + bonus.def),
    res: round1(4 + int * 1.4 + vit * 0.5 + level * 0.6 + bonus.res),
    spd: round1(12 + agi * 2.4 + bonus.spd),
    critRate: clamp(0.05 + luck * 0.006 + bonus.critRate, 0, 0.75),
    critDamage: 1.5 + luck * 0.012 + bonus.critDamage,
    evasion: clamp(0.02 + agi * 0.004 + bonus.evasion, 0, 0.45),
    accuracy: clamp(0.92 + agi * 0.003 + luck * 0.002 + bonus.accuracy, 0.5, 1.2),
  };
}

/**
 * Applique les altérations d'état de type "mod" sur des stats dérivées.
 * Les modificateurs s'additionnent puis s'appliquent multiplicativement,
 * ce qui évite les combos qui annulent une stat à zéro.
 */
export function applyStatusModifiers(stats, activeStatuses = []) {
  const deltas = { atk: 0, mag: 0, def: 0, res: 0, spd: 0, critRate: 0, accuracy: 0, evasion: 0 };

  for (const active of activeStatuses) {
    const def = getStatus(active.id);
    if (!def || def.kind !== 'mod' || !def.modifiers) continue;
    const stacks = active.stacks ?? 1;
    for (const [key, value] of Object.entries(def.modifiers)) {
      if (key in deltas) deltas[key] += value * stacks;
    }
  }

  const out = { ...stats };
  out.atk = round1(Math.max(1, stats.atk * (1 + deltas.atk)));
  out.mag = round1(Math.max(1, stats.mag * (1 + deltas.mag)));
  out.def = round1(Math.max(0, stats.def * (1 + deltas.def)));
  out.res = round1(Math.max(0, stats.res * (1 + deltas.res)));
  out.spd = round1(Math.max(1, stats.spd * (1 + deltas.spd)));
  // critRate / accuracy / evasion sont des probabilités : addition en points.
  out.critRate = clamp(stats.critRate + deltas.critRate, 0, 0.75);
  out.accuracy = clamp(stats.accuracy + deltas.accuracy, 0.4, 1.2);
  out.evasion = clamp(stats.evasion + deltas.evasion, 0, 0.6);
  return out;
}

function round1(value) {
  return Math.round(value * 10) / 10;
}
