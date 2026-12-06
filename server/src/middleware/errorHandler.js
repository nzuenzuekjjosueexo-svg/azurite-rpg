import { HttpError } from '../utils/HttpError.js';

/** 404 pour toute route non déclarée. */
export function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Route inconnue', path: req.originalUrl });
}

/** Middleware d'erreurs unique : rien ne remonte brut au client. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err instanceof HttpError ? err.status : err.status ?? 500;

  if (status >= 500) {
    console.error('[azurite]', err);
  }

  res.status(status).json({
    error: err.message ?? 'Erreur interne',
    details: err.details ?? undefined,
  });
}

/** Enveloppe un handler async pour router les rejets vers errorHandler. */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
