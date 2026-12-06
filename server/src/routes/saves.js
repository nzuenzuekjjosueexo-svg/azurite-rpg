import { Router } from 'express';
import { z } from 'zod';
import { saveGame, listSaves, loadGame, deleteSave, MAX_SLOTS } from '../services/saveService.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const savesRouter = Router({ mergeParams: true });

savesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json({ maxSlots: MAX_SLOTS, saves: await listSaves(req.params.playerId) });
  }),
);

savesRouter.post(
  '/',
  validate(
    z.object({
      characterId: z.string().min(1),
      slot: z.number().int().min(1).max(MAX_SLOTS),
      label: z.string().trim().max(48).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const { characterId, slot, label } = req.body;
    const save = await saveGame(req.params.playerId, characterId, slot, label);
    res.status(201).json({ id: save.id, slot: save.slot, label: save.label });
  }),
);

savesRouter.post(
  '/:slot/load',
  asyncHandler(async (req, res) => {
    const character = await loadGame(req.params.playerId, Number(req.params.slot));
    res.json({ character });
  }),
);

savesRouter.delete(
  '/:slot',
  asyncHandler(async (req, res) => {
    res.json(await deleteSave(req.params.playerId, Number(req.params.slot)));
  }),
);
