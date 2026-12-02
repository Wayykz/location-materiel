import { z } from 'zod';
import { badRequest } from '../utils/httpError.js';

/**
 * Valide req.body / req.query / req.params avec un schéma zod.
 * Les données nettoyées sont placées dans req.valid[source] : les champs
 * non prévus par le schéma (ex. "role", "userId") sont ignorés.
 */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return next(badRequest('Données invalides', details));
  }
  req.valid = { ...req.valid, [source]: result.data };
  next();
};

export const idParam = z.object({ id: z.coerce.number().int().positive() });
