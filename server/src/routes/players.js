import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { createPlayer, listCharacters } from '../services/characterService.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { notFound } from '../utils/HttpError.js';

export const playersRouter = Router();

const createPlayerSchema = z.object({
  name: z.string().trim().min(1).max(32).optional(),
});

/** Crée un joueur local (pas de mot de passe : jeu solo, identité stockée côté client). */
playersRouter.post(
  '/',
  validate(createPlayerSchema),
  asyncHandler(async (req, res) => {
    const player = await createPlayer(req.body.name);
    res.status(201).json(player);
  }),
);

playersRouter.get(
  '/:playerId',
  asyncHandler(async (req, res) => {
    const player = await prisma.player.findUnique({ where: { id: req.params.playerId } });
    if (!player) throw notFound('Joueur introuvable.');
    res.json({ ...player, characters: await listCharacters(player.id) });
  }),
);
