import { HttpError, notFound } from '../utils/httpError.js';
import { isForeignKeyError, isUniqueError } from '../utils/sqliteErrors.js';

export function notFoundHandler(req, res, next) {
  next(notFound('Route introuvable'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.details && { details: err.details }),
    });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Corps de requête JSON invalide' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Requête trop volumineuse' });
  }
  if (isUniqueError(err)) {
    return res.status(409).json({ error: 'Cette valeur est déjà utilisée' });
  }
  if (isForeignKeyError(err)) {
    return res.status(409).json({ error: 'Opération impossible : la ressource est liée à d’autres données' });
  }

  // Pas de détail technique renvoyé au client
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
}
