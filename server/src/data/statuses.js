/**
 * Catalogue des altérations d'état.
 *
 * kind:
 *  - "dot"     : dégâts à la fin du tour du porteur
 *  - "hot"     : soin à la fin du tour du porteur
 *  - "mod"     : modificateurs multiplicatifs de stats dérivées
 *  - "control" : empêche une action (étourdi, réduit au silence)
 *
 * potency est exprimée en fraction des PV max (dot/hot) ou en fraction
 * de la stat (mod), pour rester lisible quel que soit le niveau.
 */
export const STATUSES = {
  burn: {
    id: 'burn',
    name: 'Brûlure',
    icon: '🔥',
    kind: 'dot',
    element: 'fire',
    potency: 0.06,
    defaultDuration: 3,
    stacksMax: 3,
    description: 'Inflige 6% des PV max à la fin du tour.',
  },
  poison: {
    id: 'poison',
    name: 'Poison',
    icon: '☠️',
    kind: 'dot',
    element: 'earth',
    potency: 0.05,
    defaultDuration: 4,
    stacksMax: 3,
    description: 'Inflige 5% des PV max à la fin du tour.',
  },
  bleed: {
    id: 'bleed',
    name: 'Saignement',
    icon: '🩸',
    kind: 'dot',
    element: 'neutral',
    potency: 0.07,
    defaultDuration: 2,
    stacksMax: 2,
    description: 'Inflige 7% des PV max à la fin du tour.',
  },
  regen: {
    id: 'regen',
    name: 'Régénération',
    icon: '🌱',
    kind: 'hot',
    element: 'light',
    potency: 0.08,
    defaultDuration: 3,
    stacksMax: 1,
    description: 'Restaure 8% des PV max à la fin du tour.',
  },
  atk_up: {
    id: 'atk_up',
    name: 'Force accrue',
    icon: '⬆️',
    kind: 'mod',
    modifiers: { atk: 0.3, mag: 0.3 },
    defaultDuration: 3,
    stacksMax: 1,
    description: 'Attaque et magie +30%.',
  },
  atk_down: {
    id: 'atk_down',
    name: 'Affaiblissement',
    icon: '⬇️',
    kind: 'mod',
    modifiers: { atk: -0.25, mag: -0.25 },
    defaultDuration: 3,
    stacksMax: 1,
    description: 'Attaque et magie -25%.',
  },
  def_up: {
    id: 'def_up',
    name: 'Garde',
    icon: '🛡️',
    kind: 'mod',
    modifiers: { def: 0.35, res: 0.35 },
    defaultDuration: 2,
    stacksMax: 1,
    description: 'Défense et résistance +35%.',
  },
  def_down: {
    id: 'def_down',
    name: 'Armure brisée',
    icon: '💥',
    kind: 'mod',
    modifiers: { def: -0.3, res: -0.3 },
    defaultDuration: 3,
    stacksMax: 1,
    description: 'Défense et résistance -30%.',
  },
  haste: {
    id: 'haste',
    name: 'Célérité',
    icon: '💨',
    kind: 'mod',
    modifiers: { spd: 0.4 },
    defaultDuration: 3,
    stacksMax: 1,
    description: 'Vitesse +40%.',
  },
  slow: {
    id: 'slow',
    name: 'Lenteur',
    icon: '🐌',
    kind: 'mod',
    modifiers: { spd: -0.35 },
    defaultDuration: 3,
    stacksMax: 1,
    description: 'Vitesse -35%.',
  },
  focus: {
    id: 'focus',
    name: 'Concentration',
    icon: '🎯',
    kind: 'mod',
    modifiers: { critRate: 0.25, accuracy: 0.1 },
    defaultDuration: 2,
    stacksMax: 1,
    description: 'Taux critique +25 pts, précision +10 pts.',
  },
  stun: {
    id: 'stun',
    name: 'Étourdi',
    icon: '💫',
    kind: 'control',
    blocks: 'all',
    defaultDuration: 1,
    stacksMax: 1,
    description: 'Le tour est perdu.',
  },
  silence: {
    id: 'silence',
    name: 'Silence',
    icon: '🔇',
    kind: 'control',
    blocks: 'skills',
    defaultDuration: 2,
    stacksMax: 1,
    description: 'Empêche l’usage des compétences.',
  },
};

export function getStatus(id) {
  return STATUSES[id] ?? null;
}
