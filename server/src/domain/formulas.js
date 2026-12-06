/**
 * Toutes les formules chiffrées du jeu.
 * Ce fichier est volontairement pur (aucune I/O, aucun accès base) :
 * il est testable unitairement et rejouable à l'identique.
 */

export const ELEMENTS = ['neutral', 'fire', 'water', 'earth', 'wind', 'light', 'dark'];

/**
 * Table des affinités : ELEMENT_CHART[attaquant][défenseur] = multiplicateur.
 * Cycle : feu > vent > terre > eau > feu. Lumière et ténèbres s'opposent.
 */
export const ELEMENT_CHART = {
  neutral: { neutral: 1, fire: 1, water: 1, earth: 1, wind: 1, light: 1, dark: 1 },
  fire: { neutral: 1, fire: 0.5, water: 0.5, earth: 1, wind: 1.5, light: 1, dark: 1 },
  wind: { neutral: 1, fire: 1, water: 1, earth: 1.5, wind: 0.5, light: 1, dark: 1 },
  earth: { neutral: 1, fire: 1, water: 1.5, earth: 0.5, wind: 0.5, light: 1, dark: 1 },
  water: { neutral: 1, fire: 1.5, water: 0.5, earth: 0.5, wind: 1, light: 1, dark: 1 },
  light: { neutral: 1, fire: 1, water: 1, earth: 1, wind: 1, light: 0.5, dark: 1.6 },
  dark: { neutral: 1, fire: 1, water: 1, earth: 1, wind: 1, light: 1.6, dark: 0.5 },
};

export function elementMultiplier(attackElement = 'neutral', defenseElement = 'neutral') {
  const row = ELEMENT_CHART[attackElement] ?? ELEMENT_CHART.neutral;
  return row[defenseElement] ?? 1;
}

export function effectivenessLabel(multiplier) {
  if (multiplier > 1.05) return 'super';
  if (multiplier < 0.95) return 'weak';
  return 'normal';
}

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/* ------------------------------------------------------------------ */
/*  Progression                                                        */
/* ------------------------------------------------------------------ */

export const MAX_LEVEL = 40;

/** XP nécessaire pour passer du niveau `level` au niveau suivant. */
export function xpToNext(level) {
  if (level >= MAX_LEVEL) return Infinity;
  return Math.floor(55 * Math.pow(level, 1.55) + 25 * level);
}

/** Applique l'XP gagnée et renvoie le nouvel état de progression. */
export function applyXp({ level, xp }, gained) {
  let newLevel = level;
  let pool = xp + Math.max(0, Math.floor(gained));
  let levelsGained = 0;

  while (newLevel < MAX_LEVEL) {
    const need = xpToNext(newLevel);
    if (pool < need) break;
    pool -= need;
    newLevel += 1;
    levelsGained += 1;
  }
  if (newLevel >= MAX_LEVEL) pool = 0;

  return {
    level: newLevel,
    xp: pool,
    levelsGained,
    statPointsGained: levelsGained * 3,
    skillPointsGained: levelsGained,
    xpToNext: xpToNext(newLevel),
  };
}

/* ------------------------------------------------------------------ */
/*  Combat                                                             */
/* ------------------------------------------------------------------ */

export const ATB_THRESHOLD = 1000;
export const DAMAGE_VARIANCE = [0.92, 1.08];

/** Probabilité de toucher, bornée pour éviter les combats injouables. */
export function hitChance(accuracy, evasion) {
  return clamp(accuracy - evasion, 0.4, 0.99);
}

/**
 * Formule de dégâts centrale.
 *
 *   brut     = statOffensive * power
 *   mitigé   = brut * 100 / (100 + statDéfensive)
 *   final    = mitigé * élément * variance * critique
 *
 * La mitigation hyperbolique évite les paliers d'invulnérabilité :
 * 100 DEF = 50% de réduction, 200 DEF = 66%, jamais 100%.
 */
export function computeDamage({
  attacker,
  defender,
  power = 1,
  type = 'physical',
  element = 'neutral',
  rng,
  canCrit = true,
  ignoreDefenseRatio = 0,
}) {
  const isMagic = type === 'magical';
  const offense = isMagic ? attacker.mag : attacker.atk;
  const rawDefense = isMagic ? defender.res : defender.def;
  const defense = Math.max(0, rawDefense * (1 - clamp(ignoreDefenseRatio, 0, 1)));

  const accuracy = isMagic ? attacker.accuracy + 0.05 : attacker.accuracy;
  const toHit = hitChance(accuracy, defender.evasion);
  if (!rng.chance(toHit)) {
    return { damage: 0, missed: true, crit: false, multiplier: 1, effectiveness: 'normal' };
  }

  const base = offense * power;
  const mitigation = 100 / (100 + defense);
  const multiplier = elementMultiplier(element, defender.element);
  const variance = rng.float(DAMAGE_VARIANCE[0], DAMAGE_VARIANCE[1]);
  const crit = canCrit && rng.chance(clamp(attacker.critRate, 0, 0.75));
  const critMultiplier = crit ? attacker.critDamage : 1;

  const damage = Math.max(1, Math.round(base * mitigation * multiplier * variance * critMultiplier));

  return {
    damage,
    missed: false,
    crit,
    multiplier,
    effectiveness: effectivenessLabel(multiplier),
  };
}

/** Soin : magie * power, insensible à la défense, variance réduite. */
export function computeHeal({ caster, power = 1, rng }) {
  const variance = rng.float(0.97, 1.03);
  return Math.max(1, Math.round(caster.mag * power * variance));
}

/** Dégâts d'un DoT / soin d'un HoT, en fraction des PV max du porteur. */
export function computeTick(maxHp, potency, stacks = 1) {
  return Math.max(1, Math.round(maxHp * potency * stacks));
}

/** Chance de fuite : dépend de l'écart de vitesse avec le plus rapide des ennemis. */
export function fleeChance(playerSpd, fastestEnemySpd) {
  const ratio = playerSpd / Math.max(1, fastestEnemySpd);
  return clamp(0.25 + (ratio - 1) * 0.5, 0.1, 0.9);
}

/** Récompenses d'un monstre, mises à l'échelle de son niveau. */
export function monsterRewards(monster, level) {
  const scale = 1 + (level - monster.baseLevel) * 0.12;
  return {
    xp: Math.max(1, Math.round(monster.xp * scale)),
    gold: Math.max(0, Math.round(monster.gold * scale)),
  };
}

/** Prix de revente : 40% du prix d'achat, minimum 1 pièce. */
export function sellPrice(item) {
  return Math.max(1, Math.floor((item.price ?? 0) * 0.4));
}
