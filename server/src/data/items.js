/**
 * Catalogue statique des objets.
 *
 * kind : "weapon" | "armor" | "accessory" | "consumable" | "material"
 * bonus: modificateurs additifs appliqués aux stats (voir stats.js)
 * effect (consommables) :
 *   { hp, mp, cleanse, statuses:[{status,duration}], revive }
 */
export const ITEMS = {
  /* ------------------------ Armes ------------------------ */
  rusty_blade: {
    id: 'rusty_blade', name: 'Lame Rouillée', icon: '🗡️', kind: 'weapon', slot: 'weapon',
    rarity: 'common', price: 40, levelReq: 1, element: 'neutral',
    bonus: { atk: 6 },
    description: 'Elle a connu de meilleurs jours, mais elle coupe encore.',
  },
  iron_sword: {
    id: 'iron_sword', name: 'Épée de Fer', icon: '⚔️', kind: 'weapon', slot: 'weapon',
    rarity: 'common', price: 180, levelReq: 4, element: 'neutral',
    bonus: { atk: 15, str: 1 },
    description: 'Fiable, équilibrée, sans surprise.',
  },
  ember_staff: {
    id: 'ember_staff', name: 'Bâton de Braise', icon: '🔥', kind: 'weapon', slot: 'weapon',
    rarity: 'uncommon', price: 220, levelReq: 4, element: 'fire',
    bonus: { mag: 17, int: 2, maxMp: 10 },
    description: 'Le bois fume en permanence sans jamais se consumer.',
  },
  twin_daggers: {
    id: 'twin_daggers', name: 'Dagues Jumelles', icon: '🔪', kind: 'weapon', slot: 'weapon',
    rarity: 'uncommon', price: 240, levelReq: 5, element: 'neutral',
    bonus: { atk: 11, agi: 3, critRate: 0.06 },
    description: 'Légères. Faites pour frapper deux fois.',
  },
  tide_scepter: {
    id: 'tide_scepter', name: 'Sceptre des Marées', icon: '🔱', kind: 'weapon', slot: 'weapon',
    rarity: 'uncommon', price: 260, levelReq: 6, element: 'water',
    bonus: { mag: 15, vit: 2, res: 5 },
    description: 'Une perle d’eau vive tourne au sommet.',
  },
  azurite_blade: {
    id: 'azurite_blade', name: 'Lame d’Azurite', icon: '💠', kind: 'weapon', slot: 'weapon',
    rarity: 'rare', price: 900, levelReq: 12, element: 'light',
    bonus: { atk: 34, str: 4, critRate: 0.05, critDamage: 0.2 },
    description: 'Le cœur bleu de la lame pulse comme un second souffle.',
  },
  void_fang: {
    id: 'void_fang', name: 'Croc du Vide', icon: '🌑', kind: 'weapon', slot: 'weapon',
    rarity: 'rare', price: 980, levelReq: 14, element: 'dark',
    bonus: { atk: 30, agi: 5, luck: 3, critRate: 0.1 },
    description: 'Il boit la lumière autour de lui.',
  },
  solar_grimoire: {
    id: 'solar_grimoire', name: 'Grimoire Solaire', icon: '📕', kind: 'weapon', slot: 'weapon',
    rarity: 'epic', price: 1600, levelReq: 18, element: 'fire',
    bonus: { mag: 46, int: 6, maxMp: 30 },
    description: 'Chaque page tournée réchauffe la pièce.',
  },

  /* ------------------------ Armures ------------------------ */
  cloth_tunic: {
    id: 'cloth_tunic', name: 'Tunique de Toile', icon: '👕', kind: 'armor', slot: 'armor',
    rarity: 'common', price: 35, levelReq: 1, element: 'neutral',
    bonus: { def: 4, maxHp: 10 },
    description: 'Mieux que rien. À peine.',
  },
  leather_armor: {
    id: 'leather_armor', name: 'Armure de Cuir', icon: '🦺', kind: 'armor', slot: 'armor',
    rarity: 'common', price: 160, levelReq: 3, element: 'neutral',
    bonus: { def: 11, maxHp: 30, agi: 1 },
    description: 'Souple, silencieuse, correcte.',
  },
  mage_robe: {
    id: 'mage_robe', name: 'Robe d’Arcaniste', icon: '🥻', kind: 'armor', slot: 'armor',
    rarity: 'uncommon', price: 230, levelReq: 5, element: 'neutral',
    bonus: { def: 6, res: 16, maxMp: 20, int: 2 },
    description: 'Tissée de fils conducteurs de mana.',
  },
  chain_mail: {
    id: 'chain_mail', name: 'Cotte de Mailles', icon: '🛡️', kind: 'armor', slot: 'armor',
    rarity: 'uncommon', price: 320, levelReq: 7, element: 'neutral',
    bonus: { def: 22, maxHp: 60, spd: -2 },
    description: 'Lourde, mais elle a sauvé plus d’une vie.',
  },
  shadow_cloak: {
    id: 'shadow_cloak', name: 'Manteau d’Ombre', icon: '🧥', kind: 'armor', slot: 'armor',
    rarity: 'rare', price: 780, levelReq: 12, element: 'dark',
    bonus: { def: 18, res: 14, evasion: 0.08, agi: 3 },
    description: 'On ne le voit qu’en le cherchant.',
  },
  aegis_plate: {
    id: 'aegis_plate', name: 'Plastron d’Égide', icon: '🔰', kind: 'armor', slot: 'armor',
    rarity: 'epic', price: 1700, levelReq: 18, element: 'light',
    bonus: { def: 42, res: 30, maxHp: 140, vit: 5 },
    description: 'Forgé pour tenir la ligne quand tout cède.',
  },

  /* ------------------------ Accessoires ------------------------ */
  copper_ring: {
    id: 'copper_ring', name: 'Anneau de Cuivre', icon: '💍', kind: 'accessory', slot: 'accessory',
    rarity: 'common', price: 60, levelReq: 1, element: 'neutral',
    bonus: { luck: 2 },
    description: 'Porte-bonheur de débutant.',
  },
  vitality_pendant: {
    id: 'vitality_pendant', name: 'Pendentif de Vitalité', icon: '📿', kind: 'accessory', slot: 'accessory',
    rarity: 'uncommon', price: 260, levelReq: 5, element: 'neutral',
    bonus: { vit: 4, maxHp: 45 },
    description: 'Chaud au toucher, toujours.',
  },
  focus_band: {
    id: 'focus_band', name: 'Bandeau de Focus', icon: '🎗️', kind: 'accessory', slot: 'accessory',
    rarity: 'uncommon', price: 280, levelReq: 6, element: 'neutral',
    bonus: { critRate: 0.08, accuracy: 0.04 },
    description: 'Le monde se réduit à la cible.',
  },
  swift_boots: {
    id: 'swift_boots', name: 'Bottes Véloces', icon: '👢', kind: 'accessory', slot: 'accessory',
    rarity: 'rare', price: 640, levelReq: 10, element: 'wind',
    bonus: { agi: 6, spd: 8, evasion: 0.05 },
    description: 'Le sol semble vous rendre chaque appui.',
  },
  azure_sigil: {
    id: 'azure_sigil', name: 'Sceau d’Azur', icon: '🔷', kind: 'accessory', slot: 'accessory',
    rarity: 'epic', price: 1500, levelReq: 17, element: 'light',
    bonus: { str: 3, agi: 3, int: 3, vit: 3, luck: 3, critDamage: 0.25 },
    description: 'Le symbole d’une lignée qu’on croyait éteinte.',
  },

  /* ------------------------ Consommables ------------------------ */
  minor_potion: {
    id: 'minor_potion', name: 'Potion Mineure', icon: '🧪', kind: 'consumable', slot: null,
    rarity: 'common', price: 25, levelReq: 1, stackable: true,
    effect: { hp: 60 },
    description: 'Restaure 60 PV.',
  },
  potion: {
    id: 'potion', name: 'Potion', icon: '⚗️', kind: 'consumable', slot: null,
    rarity: 'common', price: 70, levelReq: 1, stackable: true,
    effect: { hp: 160 },
    description: 'Restaure 160 PV.',
  },
  hi_potion: {
    id: 'hi_potion', name: 'Hyper-Potion', icon: '🍾', kind: 'consumable', slot: null,
    rarity: 'uncommon', price: 190, levelReq: 1, stackable: true,
    effect: { hp: 420 },
    description: 'Restaure 420 PV.',
  },
  ether: {
    id: 'ether', name: 'Éther', icon: '💧', kind: 'consumable', slot: null,
    rarity: 'uncommon', price: 120, levelReq: 1, stackable: true,
    effect: { mp: 45 },
    description: 'Restaure 45 PM.',
  },
  hi_ether: {
    id: 'hi_ether', name: 'Hyper-Éther', icon: '🌀', kind: 'consumable', slot: null,
    rarity: 'rare', price: 300, levelReq: 1, stackable: true,
    effect: { mp: 120 },
    description: 'Restaure 120 PM.',
  },
  antidote: {
    id: 'antidote', name: 'Antidote', icon: '🌿', kind: 'consumable', slot: null,
    rarity: 'common', price: 40, levelReq: 1, stackable: true,
    effect: { cleanse: 3 },
    description: 'Dissipe jusqu’à 3 altérations négatives.',
  },
  battle_tonic: {
    id: 'battle_tonic', name: 'Tonique de Guerre', icon: '🍶', kind: 'consumable', slot: null,
    rarity: 'uncommon', price: 150, levelReq: 1, stackable: true,
    effect: { statuses: [{ status: 'atk_up', duration: 3 }, { status: 'haste', duration: 2 }] },
    description: 'Attaque et vitesse augmentées pour quelques tours.',
  },
  elixir: {
    id: 'elixir', name: 'Élixir', icon: '🏺', kind: 'consumable', slot: null,
    rarity: 'epic', price: 800, levelReq: 1, stackable: true,
    effect: { hp: 9999, mp: 9999, cleanse: 9 },
    description: 'Restaure tout et purge toutes les altérations.',
  },

  /* ------------------------ Matériaux ------------------------ */
  slime_core: {
    id: 'slime_core', name: 'Noyau de Gelée', icon: '🔵', kind: 'material', slot: null,
    rarity: 'common', price: 18, levelReq: 1, stackable: true,
    description: 'Se revend bien chez l’alchimiste.',
  },
  wolf_fang: {
    id: 'wolf_fang', name: 'Croc de Loup', icon: '🦷', kind: 'material', slot: null,
    rarity: 'common', price: 26, levelReq: 1, stackable: true,
    description: 'Encore chaud.',
  },
  cinder_shard: {
    id: 'cinder_shard', name: 'Éclat de Cendre', icon: '🪨', kind: 'material', slot: null,
    rarity: 'uncommon', price: 55, levelReq: 1, stackable: true,
    description: 'Il ne refroidit jamais complètement.',
  },
  arcane_dust: {
    id: 'arcane_dust', name: 'Poussière Arcanique', icon: '✴️', kind: 'material', slot: null,
    rarity: 'uncommon', price: 80, levelReq: 1, stackable: true,
    description: 'Flotte légèrement au-dessus de la paume.',
  },
  obsidian_heart: {
    id: 'obsidian_heart', name: 'Cœur d’Obsidienne', icon: '🖤', kind: 'material', slot: null,
    rarity: 'epic', price: 450, levelReq: 1, stackable: true,
    description: 'Il bat encore. Personne ne sait pourquoi.',
  },
};

export const RARITY_COLORS = {
  common: '#9ca3af',
  uncommon: '#34d399',
  rare: '#60a5fa',
  epic: '#c084fc',
};

export function getItem(id) {
  return ITEMS[id] ?? null;
}

export function isEquipment(item) {
  return item != null && ['weapon', 'armor', 'accessory'].includes(item.kind);
}

/** Stock de la boutique de la ville, trié par prix. */
export const SHOP_STOCK = [
  'minor_potion', 'potion', 'hi_potion', 'ether', 'hi_ether', 'antidote', 'battle_tonic',
  'rusty_blade', 'iron_sword', 'ember_staff', 'twin_daggers', 'tide_scepter',
  'cloth_tunic', 'leather_armor', 'mage_robe', 'chain_mail',
  'copper_ring', 'vitality_pendant', 'focus_band', 'swift_boots',
];
