import { Router } from 'express';
import { catalogRouter } from './catalog.js';
import { playersRouter } from './players.js';
import { charactersRouter } from './characters.js';
import { battlesRouter } from './battles.js';
import { storyRouter } from './story.js';
import { savesRouter } from './saves.js';

export const apiRouter = Router();

apiRouter.get('/health', (req, res) => res.json({ ok: true, service: 'azurite-api' }));

apiRouter.use('/catalog', catalogRouter);
apiRouter.use('/players', playersRouter);
apiRouter.use('/players/:playerId/saves', savesRouter);
apiRouter.use('/characters', charactersRouter);
apiRouter.use('/characters/:characterId/battles', battlesRouter);
apiRouter.use('/characters/:characterId/story', storyRouter);
