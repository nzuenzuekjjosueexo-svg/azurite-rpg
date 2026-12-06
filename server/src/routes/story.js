import { Router } from 'express';
import { z } from 'zod';
import { getStoryState, advance, choose } from '../services/storyService.js';
import { loadCharacter, serializeCharacter } from '../services/characterService.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const storyRouter = Router({ mergeParams: true });

storyRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await getStoryState(req.params.characterId));
  }),
);

storyRouter.post(
  '/advance',
  asyncHandler(async (req, res) => {
    const result = await advance(req.params.characterId);
    res.json({
      ...result,
      character: serializeCharacter(await loadCharacter(req.params.characterId)),
    });
  }),
);

storyRouter.post(
  '/choice',
  validate(z.object({ optionId: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const result = await choose(req.params.characterId, req.body.optionId);
    res.json({
      ...result,
      character: serializeCharacter(await loadCharacter(req.params.characterId)),
    });
  }),
);
