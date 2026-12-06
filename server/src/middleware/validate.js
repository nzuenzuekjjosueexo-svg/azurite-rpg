import { badRequest } from '../utils/HttpError.js';

/**
 * Valide `req.body` (ou une autre source) contre un schéma Zod.
 * En cas d'échec, renvoie un 400 avec le détail des champs fautifs.
 */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return next(
      badRequest(
        'Requête invalide',
        result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      ),
    );
  }
  req[source] = result.data;
  return next();
};
