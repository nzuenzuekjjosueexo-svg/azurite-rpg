/**
 * Classes jouables.
 *  base       : stats primaires au niveau 1
 *  growth     : stats gagnées automatiquement à chaque niveau
 *               (le joueur reçoit en plus 3 points libres par niveau)
 *  startSkills: compétences connues dès la création
 *  startItems  : inventaire de départ ({ itemId, quantity, equip })
 */
export const CLASSES = {
  vanguard: {
    id: 'vanguard',
    name: 'Avant-Garde',
    title: 'Le mur qui avance',
    icon: '🛡️',
    element: 'neutral',
    accent: '#38bdf8',
    description:
      'Combattant de première ligne. Beaucoup de PV, une défense solide et des frappes lourdes. Le choix le plus tolérant à l’erreur.',
    base: { str: 8, agi: 5, int: 3, vit: 9, luck: 5 },
    growth: { str: 2, agi: 1, int: 0, vit: 2, luck: 1 },
    startSkills: ['power_strike', 'guard_stance'],
    startItems: [
      { itemId: 'rusty_blade', quantity: 1, equip: 'weapon' },
      { itemId: 'cloth_tunic', quantity: 1, equip: 'armor' },
      { itemId: 'minor_potion', quantity: 3 },
    ],
  },
  pyromancer: {
    id: 'pyromancer',
    name: 'Pyromancien',
    title: 'La braise qui juge',
    icon: '🔥',
    element: 'fire',
    accent: '#fb923c',
    description:
      'Dégâts magiques massifs et zone d’effet. Fragile au corps à corps : il faut finir vite.',
    base: { str: 3, agi: 5, int: 10, vit: 5, luck: 7 },
    growth: { str: 0, agi: 1, int: 3, vit: 1, luck: 1 },
    startSkills: ['ember', 'kindle'],
    startItems: [
      { itemId: 'ember_staff', quantity: 1, equip: 'weapon' },
      { itemId: 'cloth_tunic', quantity: 1, equip: 'armor' },
      { itemId: 'ether', quantity: 2 },
      { itemId: 'minor_potion', quantity: 2 },
    ],
  },
  shade: {
    id: 'shade',
    name: 'Ombre',
    title: 'Deux coups avant le premier',
    icon: '🌑',
    element: 'dark',
    accent: '#a78bfa',
    description:
      'Vitesse extrême, critiques et poisons. Joue sur les tours supplémentaires accordés par la jauge d’action.',
    base: { str: 6, agi: 10, int: 4, vit: 4, luck: 9 },
    growth: { str: 1, agi: 3, int: 0, vit: 1, luck: 2 },
    startSkills: ['quick_slash', 'focus_mind'],
    startItems: [
      { itemId: 'twin_daggers', quantity: 1, equip: 'weapon' },
      { itemId: 'cloth_tunic', quantity: 1, equip: 'armor' },
      { itemId: 'copper_ring', quantity: 1, equip: 'accessory' },
      { itemId: 'minor_potion', quantity: 2 },
    ],
  },
  warden: {
    id: 'warden',
    name: 'Gardien',
    title: 'Celui qui tient plus longtemps',
    icon: '🌊',
    element: 'water',
    accent: '#2dd4bf',
    description:
      'Hybride soin / magie. Peu de pic de dégâts, mais gagne les combats d’usure grâce aux soins et aux dissipations.',
    base: { str: 4, agi: 5, int: 8, vit: 8, luck: 5 },
    growth: { str: 1, agi: 1, int: 2, vit: 2, luck: 1 },
    startSkills: ['mend', 'tide_lash'],
    startItems: [
      { itemId: 'tide_scepter', quantity: 1, equip: 'weapon' },
      { itemId: 'cloth_tunic', quantity: 1, equip: 'armor' },
      { itemId: 'antidote', quantity: 2 },
      { itemId: 'minor_potion', quantity: 2 },
    ],
  },
};

export function getClass(id) {
  return CLASSES[id] ?? null;
}

export const CLASS_LIST = Object.values(CLASSES);
