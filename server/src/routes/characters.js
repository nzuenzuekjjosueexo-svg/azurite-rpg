import { Router } from 'express';
import { z } from 'zod';
import {
  createCharacter,
  loadCharacter,
  serializeCharacter,
  allocateStats,
  learnSkill,
  rest,
  listCharacters,
  computeStats,
  setVitals,
} from '../services/characterService.js';
import {
  equipItem,
  unequipSlot,
  useConsumableOutOfBattle,
  buyItem,
  sellInventoryItem,
  getShopStock,
} from '../services/inventoryService.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const charactersRouter = Router();

/* ----------------------------- Création ----------------------------- */

const createSchema = z.object({
  playerId: z.string().min(1),
  name: z.string().trim().min(1).max(24),
  classId: z.enum(['vanguard', 'pyromancer', 'shade', 'warden']),
});

charactersRouter.post(
  '/',
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const character = await createCharacter(req.body);
    res.status(201).json(serializeCharacter(character));
  }),
);

charactersRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const playerId = String(req.query.playerId ?? '');
    res.json(await listCharacters(playerId));
  }),
);

charactersRouter.get(
  '/:characterId',
  asyncHandler(async (req, res) => {
    res.json(serializeCharacter(await loadCharacter(req.params.characterId)));
  }),
);

/* --------------------------- Progression --------------------------- */

const allocateSchema = z.object({
  allocations: z.record(z.string(), z.number().int().min(0)),
});

charactersRouter.post(
  '/:characterId/stats',
  validate(allocateSchema),
  asyncHandler(async (req, res) => {
    const character = await allocateStats(req.params.characterId, req.body.allocations);
    res.json(serializeCharacter(character));
  }),
);

charactersRouter.post(
  '/:characterId/skills',
  validate(z.object({ skillId: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const character = await learnSkill(req.params.characterId, req.body.skillId);
    res.json(serializeCharacter(character));
  }),
);

charactersRouter.post(
  '/:characterId/rest',
  asyncHandler(async (req, res) => {
    const { cost, character } = await rest(req.params.characterId);
    res.json({ cost, character: serializeCharacter(character) });
  }),
);

/* --------------------------- Inventaire ---------------------------- */

charactersRouter.post(
  '/:characterId/inventory/equip',
  validate(z.object({ inventoryItemId: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    await equipItem(req.params.characterId, req.body.inventoryItemId);
    res.json(serializeCharacter(await loadCharacter(req.params.characterId)));
  }),
);

charactersRouter.post(
  '/:characterId/inventory/unequip',
  validate(z.object({ slot: z.enum(['weapon', 'armor', 'accessory']) })),
  asyncHandler(async (req, res) => {
    await unequipSlot(req.params.characterId, req.body.slot);
    res.json(serializeCharacter(await loadCharacter(req.params.characterId)));
  }),
);

charactersRouter.post(
  '/:characterId/inventory/use',
  validate(z.object({ itemId: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const { characterId } = req.params;
    const { effect } = await useConsumableOutOfBattle(characterId, req.body.itemId);

    const character = await loadCharacter(characterId);
    const { stats } = computeStats(character);
    await setVitals(
      characterId,
      Math.min(stats.maxHp, character.currentHp + (effect.hp ?? 0)),
      Math.min(stats.maxMp, character.currentMp + (effect.mp ?? 0)),
    );

    res.json({ effect, character: serializeCharacter(await loadCharacter(characterId)) });
  }),
);

/* ----------------------------- Boutique ---------------------------- */

charactersRouter.get(
  '/:characterId/shop',
  asyncHandler(async (req, res) => {
    res.json({ stock: getShopStock() });
  }),
);

charactersRouter.post(
  '/:characterId/shop/buy',
  validate(z.object({ itemId: z.string().min(1), quantity: z.number().int().min(1).max(99).default(1) })),
  asyncHandler(async (req, res) => {
    const result = await buyItem(req.params.characterId, req.body.itemId, req.body.quantity);
    res.json({ ...result, character: serializeCharacter(await loadCharacter(req.params.characterId)) });
  }),
);

charactersRouter.post(
  '/:characterId/shop/sell',
  validate(z.object({ inventoryItemId: z.string().min(1), quantity: z.number().int().min(1).max(99).default(1) })),
  asyncHandler(async (req, res) => {
    const result = await sellInventoryItem(req.params.characterId, req.body.inventoryItemId, req.body.quantity);
    res.json({ ...result, character: serializeCharacter(await loadCharacter(req.params.characterId)) });
  }),
);
