import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db } from '../db/index.js';
import { forbidden, unauthorized } from '../utils/httpError.js';

function readToken(req) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

/**
 * Vérifie le JWT puis recharge l'utilisateur depuis la base : le rôle utilisé
 * est toujours celui de la base (un changement de rôle est pris en compte
 * immédiatement, un compte supprimé n'a plus accès).
 */
export function authenticate(req, res, next) {
  const token = readToken(req);
  if (!token) return next(unauthorized());

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return next(unauthorized('Session invalide ou expirée'));
  }

  const user = db
    .prepare('SELECT id, email, first_name, last_name, role, created_at FROM users WHERE id = ?')
    .get(Number(payload.sub));
  if (!user) return next(unauthorized('Session invalide ou expirée'));

  req.user = user;
  next();
}

/** Pour les routes publiques qui affichent plus d'infos à un admin connecté. */
export function optionalAuth(req, res, next) {
  if (!readToken(req)) return next();
  authenticate(req, res, next);
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden());
  next();
};

export const isAdmin = (req) => req.user?.role === 'ADMIN';
