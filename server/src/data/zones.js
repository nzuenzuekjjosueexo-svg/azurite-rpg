/**
 * Zones d'exploration libre (grinding hors campagne).
 * `pool` : monstres possibles. `groupSize` : bornes du nombre d'ennemis.
 * `levelRange` : niveau réel auquel les monstres sont instanciés.
 */
export const ZONES = {
  verdant_hollow: {
    id: 'verdant_hollow',
    name: 'Le Creux Verdoyant',
    icon: '🌲',
    element: 'earth',
    levelRange: [1, 5],
    groupSize: [1, 2],
    recommendedLevel: 1,
    pool: ['green_slime', 'hollow_rat', 'thorn_sprite', 'grey_wolf'],
    description:
      'Une cuvette boisée où la lumière n’arrive qu’en fin d’après-midi. Le premier endroit où l’on apprend à mourir proprement.',
  },
  ember_causeway: {
    id: 'ember_causeway',
    name: 'La Chaussée de Braise',
    icon: '🔥',
    element: 'fire',
    levelRange: [6, 12],
    groupSize: [1, 3],
    recommendedLevel: 7,
    pool: ['cinder_hound', 'ash_wraith', 'magma_brute', 'grey_wolf'],
    description:
      'Une route de basalte qui traverse une plaine qui brûle encore, deux siècles après.',
  },
  sunken_archive: {
    id: 'sunken_archive',
    name: 'L’Archive Engloutie',
    icon: '📚',
    element: 'water',
    levelRange: [12, 18],
    groupSize: [1, 3],
    recommendedLevel: 13,
    pool: ['drowned_scribe', 'archive_golem', 'memory_leech', 'ash_wraith'],
    description:
      'Des kilomètres de rayonnages sous deux mètres d’eau noire. Les livres, eux, sont intacts.',
  },
  obsidian_spire: {
    id: 'obsidian_spire',
    name: 'La Flèche d’Obsidienne',
    icon: '🗼',
    element: 'dark',
    levelRange: [18, 26],
    groupSize: [1, 3],
    recommendedLevel: 19,
    pool: ['obsidian_knight', 'spire_seraph', 'archive_golem', 'memory_leech'],
    description:
      'Une tour de verre volcanique qui n’a pas été bâtie : elle a poussé.',
  },
  azure_vault: {
    id: 'azure_vault',
    name: 'La Chambre d’Azur',
    icon: '💠',
    element: 'light',
    levelRange: [26, 32],
    groupSize: [1, 2],
    recommendedLevel: 27,
    pool: ['spire_seraph', 'obsidian_knight'],
    description:
      'Au sommet de la Flèche. Tout y est bleu, et rien n’y projette d’ombre.',
  },
};

export function getZone(id) {
  return ZONES[id] ?? null;
}

export const ZONE_LIST = Object.values(ZONES);
