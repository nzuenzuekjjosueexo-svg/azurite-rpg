/**
 * Bestiaire.
 *
 * Les `moves` respectent exactement le même contrat que les compétences
 * (voir data/skills.js) : le moteur de combat ne fait aucune distinction
 * entre une compétence de joueur et une capacité de monstre.
 *
 * `weight` pondère le choix de l'IA. `cooldown` est exprimé en tours.
 */
const basicAttack = (element = 'neutral', power = 1) => ({
  id: 'strike',
  name: 'Attaque',
  icon: '👊',
  type: 'physical',
  target: 'enemy',
  element,
  power,
  hits: 1,
  mpCost: 0,
  effects: [],
  self: [],
  cleanse: 0,
  weight: 10,
  cooldown: 0,
});

export const MONSTERS = {
  /* ---------------- Verdant Hollow (1-5) ---------------- */
  green_slime: {
    id: 'green_slime', name: 'Gelée Verte', icon: '🟢', element: 'water', baseLevel: 1,
    primary: { str: 4, agi: 2, int: 2, vit: 5, luck: 2 },
    bonus: { maxHp: -10 },
    xp: 14, gold: 9, ai: 'aggressive',
    moves: [
      basicAttack('water', 1),
      {
        id: 'dissolve', name: 'Dissolution', icon: '🫧', type: 'magical', target: 'enemy',
        element: 'water', power: 0.9, hits: 1, mpCost: 0,
        effects: [{ status: 'def_down', chance: 0.4, duration: 2 }],
        self: [], cleanse: 0, weight: 4, cooldown: 2,
      },
    ],
    loot: [{ itemId: 'slime_core', chance: 0.6, min: 1, max: 2 }, { itemId: 'minor_potion', chance: 0.15, min: 1, max: 1 }],
  },
  hollow_rat: {
    id: 'hollow_rat', name: 'Rat des Creux', icon: '🐀', element: 'neutral', baseLevel: 1,
    primary: { str: 3, agi: 7, int: 1, vit: 3, luck: 4 },
    bonus: {},
    xp: 12, gold: 7, ai: 'aggressive',
    moves: [
      basicAttack('neutral', 1),
      {
        id: 'gnaw', name: 'Rongement', icon: '🦷', type: 'physical', target: 'enemy',
        element: 'neutral', power: 0.8, hits: 2, mpCost: 0,
        effects: [{ status: 'bleed', chance: 0.3, duration: 2 }],
        self: [], cleanse: 0, weight: 6, cooldown: 1,
      },
    ],
    loot: [{ itemId: 'wolf_fang', chance: 0.35, min: 1, max: 1 }],
  },
  thorn_sprite: {
    id: 'thorn_sprite', name: 'Sylphe Épineuse', icon: '🌿', element: 'earth', baseLevel: 3,
    primary: { str: 4, agi: 6, int: 6, vit: 4, luck: 5 },
    bonus: {},
    xp: 26, gold: 16, ai: 'caster',
    moves: [
      basicAttack('earth', 0.9),
      {
        id: 'thorn_dart', name: 'Dard d’Épine', icon: '🌵', type: 'magical', target: 'enemy',
        element: 'earth', power: 1.3, hits: 1, mpCost: 0,
        effects: [{ status: 'poison', chance: 0.5, duration: 3 }],
        self: [], cleanse: 0, weight: 8, cooldown: 0,
      },
      {
        id: 'bark_skin', name: 'Peau d’Écorce', icon: '🪵', type: 'support', target: 'self',
        element: 'earth', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'def_up', chance: 1, duration: 3 }], cleanse: 0,
        weight: 3, cooldown: 4,
      },
    ],
    loot: [{ itemId: 'arcane_dust', chance: 0.3, min: 1, max: 1 }, { itemId: 'antidote', chance: 0.2, min: 1, max: 1 }],
  },
  grey_wolf: {
    id: 'grey_wolf', name: 'Loup Gris', icon: '🐺', element: 'wind', baseLevel: 4,
    primary: { str: 8, agi: 9, int: 2, vit: 6, luck: 5 },
    bonus: {},
    xp: 34, gold: 21, ai: 'aggressive',
    moves: [
      basicAttack('neutral', 1.1),
      {
        id: 'rend', name: 'Lacération', icon: '🩸', type: 'physical', target: 'enemy',
        element: 'wind', power: 1.5, hits: 1, mpCost: 0,
        effects: [{ status: 'bleed', chance: 0.6, duration: 2 }],
        self: [], cleanse: 0, weight: 7, cooldown: 2,
      },
      {
        id: 'howl', name: 'Hurlement', icon: '📢', type: 'support', target: 'self',
        element: 'neutral', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'atk_up', chance: 1, duration: 3 }], cleanse: 0,
        weight: 3, cooldown: 5,
      },
    ],
    loot: [{ itemId: 'wolf_fang', chance: 0.7, min: 1, max: 2 }, { itemId: 'potion', chance: 0.15, min: 1, max: 1 }],
  },

  /* ---------------- Ember Causeway (6-11) ---------------- */
  cinder_hound: {
    id: 'cinder_hound', name: 'Molosse de Cendre', icon: '🐕‍🦺', element: 'fire', baseLevel: 7,
    primary: { str: 12, agi: 10, int: 5, vit: 9, luck: 6 },
    bonus: {},
    xp: 62, gold: 38, ai: 'aggressive',
    moves: [
      basicAttack('fire', 1.1),
      {
        id: 'ember_bite', name: 'Morsure Ardente', icon: '🔥', type: 'physical', target: 'enemy',
        element: 'fire', power: 1.6, hits: 1, mpCost: 0,
        effects: [{ status: 'burn', chance: 0.55, duration: 3 }],
        self: [], cleanse: 0, weight: 8, cooldown: 2,
      },
    ],
    loot: [{ itemId: 'cinder_shard', chance: 0.55, min: 1, max: 2 }, { itemId: 'potion', chance: 0.2, min: 1, max: 1 }],
  },
  ash_wraith: {
    id: 'ash_wraith', name: 'Spectre de Cendre', icon: '👻', element: 'dark', baseLevel: 8,
    primary: { str: 6, agi: 12, int: 12, vit: 7, luck: 8 },
    bonus: { evasion: 0.08 },
    xp: 74, gold: 44, ai: 'caster',
    moves: [
      basicAttack('dark', 0.9),
      {
        id: 'soul_drain', name: 'Drain d’Âme', icon: '🕯️', type: 'magical', target: 'enemy',
        element: 'dark', power: 1.5, hits: 1, mpCost: 0,
        effects: [{ status: 'atk_down', chance: 0.5, duration: 3 }],
        self: [], cleanse: 0, weight: 8, cooldown: 0,
      },
      {
        id: 'hex', name: 'Malédiction', icon: '🔇', type: 'support', target: 'enemy',
        element: 'dark', power: 0, hits: 0, mpCost: 0,
        effects: [{ status: 'silence', chance: 0.55, duration: 2 }],
        self: [], cleanse: 0, weight: 4, cooldown: 4,
      },
    ],
    loot: [{ itemId: 'arcane_dust', chance: 0.5, min: 1, max: 2 }, { itemId: 'ether', chance: 0.25, min: 1, max: 1 }],
  },
  magma_brute: {
    id: 'magma_brute', name: 'Brute de Magma', icon: '🌋', element: 'fire', baseLevel: 10,
    primary: { str: 16, agi: 5, int: 6, vit: 15, luck: 4 },
    bonus: { def: 8 },
    xp: 96, gold: 62, ai: 'aggressive',
    moves: [
      basicAttack('fire', 1.2),
      {
        id: 'magma_slam', name: 'Écrasement de Magma', icon: '💢', type: 'physical', target: 'enemy',
        element: 'fire', power: 2, hits: 1, mpCost: 0,
        effects: [{ status: 'stun', chance: 0.25, duration: 1 }],
        self: [], cleanse: 0, weight: 6, cooldown: 3,
      },
      {
        id: 'harden', name: 'Durcissement', icon: '🪨', type: 'support', target: 'self',
        element: 'earth', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'def_up', chance: 1, duration: 3 }], cleanse: 0,
        weight: 3, cooldown: 5,
      },
    ],
    loot: [{ itemId: 'cinder_shard', chance: 0.7, min: 1, max: 3 }, { itemId: 'hi_potion', chance: 0.15, min: 1, max: 1 }],
  },

  /* ---------------- Sunken Archive (12-17) ---------------- */
  drowned_scribe: {
    id: 'drowned_scribe', name: 'Scribe Noyé', icon: '📜', element: 'water', baseLevel: 13,
    primary: { str: 8, agi: 9, int: 18, vit: 11, luck: 7 },
    bonus: { res: 10 },
    xp: 145, gold: 88, ai: 'caster',
    moves: [
      basicAttack('water', 0.9),
      {
        id: 'ink_flood', name: 'Marée d’Encre', icon: '🌊', type: 'magical', target: 'enemy',
        element: 'water', power: 1.8, hits: 1, mpCost: 0,
        effects: [{ status: 'slow', chance: 0.6, duration: 3 }],
        self: [], cleanse: 0, weight: 8, cooldown: 0,
      },
      {
        id: 'erase', name: 'Effacement', icon: '🧽', type: 'magical', target: 'enemy',
        element: 'neutral', power: 1.2, hits: 1, mpCost: 0,
        effects: [{ status: 'silence', chance: 0.6, duration: 2 }],
        self: [], cleanse: 0, weight: 5, cooldown: 4,
      },
    ],
    loot: [{ itemId: 'arcane_dust', chance: 0.6, min: 1, max: 3 }, { itemId: 'hi_ether', chance: 0.12, min: 1, max: 1 }],
  },
  archive_golem: {
    id: 'archive_golem', name: 'Golem d’Archives', icon: '🗿', element: 'earth', baseLevel: 15,
    primary: { str: 20, agi: 4, int: 8, vit: 22, luck: 4 },
    bonus: { def: 16, res: 8 },
    xp: 190, gold: 120, ai: 'aggressive',
    moves: [
      basicAttack('earth', 1.2),
      {
        id: 'tome_crush', name: 'Broyeur de Tomes', icon: '📚', type: 'physical', target: 'enemy',
        element: 'earth', power: 2.2, hits: 1, mpCost: 0,
        effects: [{ status: 'def_down', chance: 0.5, duration: 3 }],
        self: [], cleanse: 0, weight: 7, cooldown: 3,
      },
    ],
    loot: [{ itemId: 'obsidian_heart', chance: 0.08, min: 1, max: 1 }, { itemId: 'hi_potion', chance: 0.3, min: 1, max: 1 }],
  },
  memory_leech: {
    id: 'memory_leech', name: 'Sangsue Mnésique', icon: '🪱', element: 'dark', baseLevel: 14,
    primary: { str: 10, agi: 15, int: 13, vit: 9, luck: 10 },
    bonus: { evasion: 0.1 },
    xp: 160, gold: 95, ai: 'trickster',
    moves: [
      basicAttack('dark', 1),
      {
        id: 'siphon', name: 'Siphon', icon: '🌀', type: 'magical', target: 'enemy',
        element: 'dark', power: 1.4, hits: 1, mpCost: 0,
        effects: [{ status: 'atk_down', chance: 0.5, duration: 3 }, { status: 'slow', chance: 0.4, duration: 2 }],
        self: [], cleanse: 0, weight: 8, cooldown: 1,
      },
      {
        id: 'blur', name: 'Estompement', icon: '💨', type: 'support', target: 'self',
        element: 'wind', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'haste', chance: 1, duration: 3 }], cleanse: 0,
        weight: 4, cooldown: 4,
      },
    ],
    loot: [{ itemId: 'arcane_dust', chance: 0.55, min: 1, max: 2 }, { itemId: 'ether', chance: 0.3, min: 1, max: 2 }],
  },

  /* ---------------- Obsidian Spire (18-25) ---------------- */
  obsidian_knight: {
    id: 'obsidian_knight', name: 'Chevalier d’Obsidienne', icon: '🖤', element: 'dark', baseLevel: 19,
    primary: { str: 24, agi: 12, int: 10, vit: 20, luck: 8 },
    bonus: { def: 18, res: 12 },
    xp: 280, gold: 175, ai: 'aggressive',
    moves: [
      basicAttack('dark', 1.2),
      {
        id: 'black_cleave', name: 'Fendoir Noir', icon: '⚫', type: 'physical', target: 'enemy',
        element: 'dark', power: 2.4, hits: 1, mpCost: 0,
        effects: [{ status: 'bleed', chance: 0.6, duration: 3 }],
        self: [], cleanse: 0, weight: 8, cooldown: 2,
      },
      {
        id: 'oath', name: 'Serment Brisé', icon: '⚜️', type: 'support', target: 'self',
        element: 'dark', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'atk_up', chance: 1, duration: 3 }, { status: 'def_up', chance: 1, duration: 2 }],
        cleanse: 0, weight: 3, cooldown: 5,
      },
    ],
    loot: [{ itemId: 'obsidian_heart', chance: 0.25, min: 1, max: 1 }, { itemId: 'hi_potion', chance: 0.35, min: 1, max: 2 }],
  },
  spire_seraph: {
    id: 'spire_seraph', name: 'Séraphin de la Flèche', icon: '🕊️', element: 'light', baseLevel: 21,
    primary: { str: 14, agi: 18, int: 24, vit: 16, luck: 12 },
    bonus: { res: 20 },
    xp: 320, gold: 200, ai: 'caster',
    moves: [
      basicAttack('light', 1),
      {
        id: 'judgement_ray', name: 'Rayon de Jugement', icon: '☀️', type: 'magical', target: 'enemy',
        element: 'light', power: 2.3, hits: 1, mpCost: 0,
        effects: [], self: [], cleanse: 0, weight: 8, cooldown: 1,
      },
      {
        id: 'benediction', name: 'Bénédiction', icon: '✨', type: 'support', target: 'self',
        element: 'light', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'regen', chance: 1, duration: 3 }], cleanse: 3,
        weight: 4, cooldown: 4,
      },
    ],
    loot: [{ itemId: 'obsidian_heart', chance: 0.2, min: 1, max: 1 }, { itemId: 'hi_ether', chance: 0.3, min: 1, max: 1 }],
  },

  /* ---------------- Boss de chapitre ---------------- */
  boss_bramble_king: {
    id: 'boss_bramble_king', name: 'Roi des Ronces', icon: '👑', element: 'earth', baseLevel: 6,
    primary: { str: 12, agi: 7, int: 9, vit: 16, luck: 6 },
    bonus: { maxHp: 160, def: 6 },
    xp: 220, gold: 180, ai: 'boss', boss: true,
    moves: [
      basicAttack('earth', 1.2),
      {
        id: 'bramble_lash', name: 'Fouet de Ronces', icon: '🌿', type: 'physical', target: 'enemy',
        element: 'earth', power: 1.7, hits: 1, mpCost: 0,
        effects: [{ status: 'poison', chance: 0.7, duration: 4 }],
        self: [], cleanse: 0, weight: 8, cooldown: 2,
      },
      {
        id: 'root_prison', name: 'Prison de Racines', icon: '🕸️', type: 'support', target: 'enemy',
        element: 'earth', power: 0, hits: 0, mpCost: 0,
        effects: [{ status: 'stun', chance: 0.5, duration: 1 }, { status: 'slow', chance: 0.8, duration: 3 }],
        self: [], cleanse: 0, weight: 5, cooldown: 4,
      },
      {
        id: 'verdant_surge', name: 'Sève Vivace', icon: '🌱', type: 'support', target: 'self',
        element: 'light', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'regen', chance: 1, duration: 3 }, { status: 'def_up', chance: 1, duration: 2 }],
        cleanse: 2, weight: 4, cooldown: 5,
      },
    ],
    loot: [
      { itemId: 'iron_sword', chance: 1, min: 1, max: 1 },
      { itemId: 'potion', chance: 1, min: 2, max: 3 },
      { itemId: 'arcane_dust', chance: 0.8, min: 1, max: 2 },
    ],
  },
  boss_ash_tyrant: {
    id: 'boss_ash_tyrant', name: 'Tyran des Cendres', icon: '🔱', element: 'fire', baseLevel: 12,
    primary: { str: 20, agi: 12, int: 16, vit: 20, luck: 8 },
    bonus: { maxHp: 320, def: 10, res: 10 },
    xp: 520, gold: 420, ai: 'boss', boss: true,
    moves: [
      basicAttack('fire', 1.2),
      {
        id: 'pyre_wave', name: 'Vague de Bûcher', icon: '🔥', type: 'magical', target: 'enemy',
        element: 'fire', power: 2.1, hits: 1, mpCost: 0,
        effects: [{ status: 'burn', chance: 0.8, duration: 3 }],
        self: [], cleanse: 0, weight: 8, cooldown: 1,
      },
      {
        id: 'shatter_guard', name: 'Brise-Garde', icon: '💥', type: 'physical', target: 'enemy',
        element: 'neutral', power: 1.9, hits: 1, mpCost: 0,
        effects: [{ status: 'def_down', chance: 0.85, duration: 3 }],
        self: [], cleanse: 0, weight: 6, cooldown: 3,
      },
      {
        id: 'crown_of_ash', name: 'Couronne de Cendres', icon: '👑', type: 'support', target: 'self',
        element: 'fire', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'atk_up', chance: 1, duration: 3 }, { status: 'haste', chance: 1, duration: 3 }],
        cleanse: 3, weight: 4, cooldown: 5,
      },
    ],
    loot: [
      { itemId: 'chain_mail', chance: 1, min: 1, max: 1 },
      { itemId: 'hi_potion', chance: 1, min: 2, max: 3 },
      { itemId: 'cinder_shard', chance: 1, min: 2, max: 4 },
    ],
  },
  boss_archivist: {
    id: 'boss_archivist', name: 'L’Archiviste', icon: '📖', element: 'water', baseLevel: 17,
    primary: { str: 14, agi: 16, int: 26, vit: 22, luck: 12 },
    bonus: { maxHp: 480, res: 24, def: 10 },
    xp: 900, gold: 700, ai: 'boss', boss: true,
    moves: [
      basicAttack('water', 1.1),
      {
        id: 'index_of_ruin', name: 'Index de la Ruine', icon: '📕', type: 'magical', target: 'enemy',
        element: 'water', power: 2.4, hits: 1, mpCost: 0,
        effects: [{ status: 'slow', chance: 0.7, duration: 3 }],
        self: [], cleanse: 0, weight: 8, cooldown: 1,
      },
      {
        id: 'redaction', name: 'Caviardage', icon: '🖋️', type: 'magical', target: 'enemy',
        element: 'dark', power: 1.6, hits: 1, mpCost: 0,
        effects: [{ status: 'silence', chance: 0.8, duration: 2 }, { status: 'atk_down', chance: 0.6, duration: 3 }],
        self: [], cleanse: 0, weight: 6, cooldown: 4,
      },
      {
        id: 'rewrite', name: 'Réécriture', icon: '♻️', type: 'support', target: 'self',
        element: 'light', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'regen', chance: 1, duration: 4 }, { status: 'def_up', chance: 1, duration: 3 }],
        cleanse: 9, weight: 5, cooldown: 5,
      },
    ],
    loot: [
      { itemId: 'shadow_cloak', chance: 1, min: 1, max: 1 },
      { itemId: 'hi_ether', chance: 1, min: 2, max: 2 },
      { itemId: 'obsidian_heart', chance: 0.6, min: 1, max: 1 },
    ],
  },
  boss_hollow_regent: {
    id: 'boss_hollow_regent', name: 'Régent Creux', icon: '☠️', element: 'dark', baseLevel: 23,
    primary: { str: 28, agi: 20, int: 24, vit: 26, luck: 14 },
    bonus: { maxHp: 760, def: 24, res: 24 },
    xp: 1600, gold: 1200, ai: 'boss', boss: true,
    moves: [
      basicAttack('dark', 1.3),
      {
        id: 'null_edge', name: 'Tranchant Nul', icon: '🌑', type: 'physical', target: 'enemy',
        element: 'dark', power: 2.6, hits: 1, mpCost: 0,
        effects: [{ status: 'bleed', chance: 0.7, duration: 3 }],
        self: [], cleanse: 0, weight: 8, cooldown: 2, ignoreDefenseRatio: 0.3,
      },
      {
        id: 'entropy', name: 'Entropie', icon: '🕳️', type: 'magical', target: 'enemy',
        element: 'dark', power: 2.2, hits: 1, mpCost: 0,
        effects: [{ status: 'def_down', chance: 0.8, duration: 3 }, { status: 'slow', chance: 0.6, duration: 3 }],
        self: [], cleanse: 0, weight: 7, cooldown: 3,
      },
      {
        id: 'regency', name: 'Régence', icon: '👁️', type: 'support', target: 'self',
        element: 'dark', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [{ status: 'atk_up', chance: 1, duration: 3 }, { status: 'haste', chance: 1, duration: 3 }, { status: 'regen', chance: 1, duration: 3 }],
        cleanse: 9, weight: 5, cooldown: 6,
      },
    ],
    loot: [
      { itemId: 'azurite_blade', chance: 1, min: 1, max: 1 },
      { itemId: 'aegis_plate', chance: 0.5, min: 1, max: 1 },
      { itemId: 'elixir', chance: 1, min: 1, max: 2 },
    ],
  },
  boss_azure_echo: {
    id: 'boss_azure_echo', name: 'Écho d’Azur', icon: '💠', element: 'light', baseLevel: 27,
    primary: { str: 30, agi: 26, int: 30, vit: 28, luck: 18 },
    bonus: { maxHp: 1100, def: 28, res: 28, critRate: 0.15 },
    xp: 3000, gold: 2500, ai: 'boss', boss: true,
    moves: [
      basicAttack('light', 1.4),
      {
        id: 'mirror_strike', name: 'Frappe Miroir', icon: '🪞', type: 'physical', target: 'enemy',
        element: 'light', power: 2.8, hits: 1, mpCost: 0,
        effects: [{ status: 'stun', chance: 0.3, duration: 1 }],
        self: [], cleanse: 0, weight: 8, cooldown: 2, ignoreDefenseRatio: 0.25,
      },
      {
        id: 'azure_requiem', name: 'Requiem d’Azur', icon: '💠', type: 'magical', target: 'enemy',
        element: 'light', power: 3.1, hits: 1, mpCost: 0,
        effects: [{ status: 'silence', chance: 0.6, duration: 2 }],
        self: [], cleanse: 0, weight: 7, cooldown: 3,
      },
      {
        id: 'recursion', name: 'Récursion', icon: '♾️', type: 'support', target: 'self',
        element: 'light', power: 0, hits: 0, mpCost: 0,
        effects: [], self: [
          { status: 'haste', chance: 1, duration: 3 },
          { status: 'focus', chance: 1, duration: 3 },
          { status: 'regen', chance: 1, duration: 3 },
        ],
        cleanse: 9, weight: 5, cooldown: 6,
      },
    ],
    loot: [
      { itemId: 'azure_sigil', chance: 1, min: 1, max: 1 },
      { itemId: 'solar_grimoire', chance: 0.6, min: 1, max: 1 },
      { itemId: 'elixir', chance: 1, min: 2, max: 3 },
    ],
  },
};

export function getMonster(id) {
  return MONSTERS[id] ?? null;
}
