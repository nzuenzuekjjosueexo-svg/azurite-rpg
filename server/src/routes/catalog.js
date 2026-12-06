import { Router } from 'express';
import { CLASS_LIST } from '../data/classes.js';
import { ITEMS, RARITY_COLORS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { STATUSES } from '../data/statuses.js';
import { ZONE_LIST } from '../data/zones.js';
import { MONSTERS } from '../data/monsters.js';
import { CHAPTER_SUMMARIES } from '../data/story.js';
import { ELEMENT_CHART } from '../domain/formulas.js';
import { PRIMARY_LABELS } from '../domain/stats.js';
import { getShopStock } from '../services/inventoryService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const catalogRouter = Router();

/** Toutes les données statiques dont le client a besoin, en un appel. */
catalogRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json({
      classes: CLASS_LIST,
      items: ITEMS,
      skills: SKILLS,
      statuses: STATUSES,
      zones: ZONE_LIST,
      chapters: CHAPTER_SUMMARIES,
      elementChart: ELEMENT_CHART,
      primaryLabels: PRIMARY_LABELS,
      rarityColors: RARITY_COLORS,
      shop: getShopStock(),
      bestiary: Object.values(MONSTERS).map((m) => ({
        id: m.id, name: m.name, icon: m.icon, element: m.element,
        baseLevel: m.baseLevel, boss: Boolean(m.boss),
      })),
    });
  }),
);
