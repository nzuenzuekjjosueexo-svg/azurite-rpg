import { Router } from 'express';
import { z } from 'zod';
import {
  startFreeBattle,
  startStoryBattle,
  getActiveBattle,
  getBattle,
  act,
  forfeit,
} from '../services/battleService.js';
import { loadCharacter, serializeCharacter } from '../services/characterService.js';
import { serializeBattle } from '../domain/battleEngine.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const battlesRouter = Router({ mergeParams: true });

/* Démarrage --------------------------------------------------------- */

battlesRouter.post(
  '/',
  validate(z.object({ zoneId: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const result = await startFreeBattle(req.params.characterId, req.body.zoneId);
    res.status(201).json({
      ...result,
      character: serializeCharacter(await loadCharacter(req.params.characterId)),
    });
  }),
);

battlesRouter.post(
  '/story',
  asyncHandler(async (req, res) => {
    const result = await startStoryBattle(req.params.characterId);
    res.status(201).json({
      ...result,
      character: serializeCharacter(await loadCharacter(req.params.characterId)),
    });
  }),
);

/* Lecture ----------------------------------------------------------- */

battlesRouter.get(
  '/active',
  asyncHandler(async (req, res) => {
    const row = await getActiveBattle(req.params.characterId);
    if (!row) return res.json({ battle: null });
    const state = JSON.parse(row.stateJson);
    return res.json({ battle: serializeBattle(state, row.id), battleId: row.id });
  }),
);

battlesRouter.get(
  '/:battleId',
  asyncHandler(async (req, res) => {
    res.json(await getBattle(req.params.battleId, req.params.characterId));
  }),
);

/* Actions ----------------------------------------------------------- */

const actionSchema = z.object({
  type: z.enum(['attack', 'skill', 'item', 'defend', 'flee']),
  skillId: z.string().optional(),
  itemId: z.string().optional(),
  targetId: z.string().optional(),
});

battlesRouter.post(
  '/:battleId/actions',
  validate(actionSchema),
  asyncHandler(async (req, res) => {
    const result = await act(req.params.battleId, req.params.characterId, req.body);
    res.json({
      battle: result.battle,
      events: result.events,
      outcome: result.outcome,
      character: serializeCharacter(result.character),
    });
  }),
);

battlesRouter.post(
  '/:battleId/forfeit',
  asyncHandler(async (req, res) => {
    const outcome = await forfeit(req.params.battleId, req.params.characterId);
    res.json({
      outcome,
      character: serializeCharacter(await loadCharacter(req.params.characterId)),
    });
  }),
);
