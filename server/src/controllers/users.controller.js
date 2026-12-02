import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../db/index.js';
import { badRequest, fieldError, notFound } from '../utils/httpError.js';
import { likePattern, listQuerySchema, orderClause, paginate } from '../utils/listQuery.js';
import { toPublicUser } from '../utils/toPublicUser.js';
import { passwordSchema } from './auth.controller.js';

const ROLES = ['USER', 'ADMIN'];
const PUBLIC_COLUMNS = 'id, email, first_name, last_name, role, created_at';
const SORT = { email: 'email', lastName: 'last_name', role: 'role', createdAt: 'created_at' };

export const listUsersQuery = listQuerySchema(Object.keys(SORT), {
  role: z.enum(ROLES).optional(),
});

export const updateMeSchema = z
  .object({
    firstName: z.string().trim().min(1).max(50).optional(),
    lastName: z.string().trim().min(1).max(50).optional(),
    currentPassword: z.string().max(72).optional(),
    newPassword: passwordSchema.optional(),
  })
  .refine((data) => !data.newPassword || data.currentPassword, {
    message: 'Le mot de passe actuel est requis',
    path: ['currentPassword'],
  });

export const updateRoleSchema = z.object({ role: z.enum(ROLES) });

function findUser(id) {
  const user = db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(id);
  if (!user) throw notFound('Utilisateur introuvable');
  return user;
}

export function listUsers(req, res) {
  const query = req.valid.query;
  const conditions = [];
  const params = [];

  if (query.search) {
    const pattern = likePattern(query.search);
    conditions.push(
      "(email LIKE ? ESCAPE '\\' OR first_name LIKE ? ESCAPE '\\' OR last_name LIKE ? ESCAPE '\\')",
    );
    params.push(pattern, pattern, pattern);
  }
  if (query.role) {
    conditions.push('role = ?');
    params.push(query.role);
  }

  const { rows, meta } = paginate({
    select: PUBLIC_COLUMNS,
    from: 'FROM users',
    conditions,
    params,
    orderBy: orderClause(query, SORT, 'created_at DESC', 'id'),
    page: query.page,
    limit: query.limit,
  });
  res.json({ data: rows.map(toPublicUser), meta });
}

export function getUser(req, res) {
  res.json(toPublicUser(findUser(req.valid.params.id)));
}

/** Un utilisateur ne modifie que son propre profil : l'id vient du jeton, pas de la requête. */
export async function updateMe(req, res) {
  const data = req.valid.body;
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

  let passwordHash = current.password_hash;
  if (data.newPassword) {
    const valid = await bcrypt.compare(data.currentPassword, current.password_hash);
    if (!valid) throw fieldError('currentPassword', 'Mot de passe actuel incorrect');
    passwordHash = await bcrypt.hash(data.newPassword, 10);
  }

  db.prepare('UPDATE users SET first_name = ?, last_name = ?, password_hash = ? WHERE id = ?').run(
    data.firstName ?? current.first_name,
    data.lastName ?? current.last_name,
    passwordHash,
    current.id,
  );
  res.json(toPublicUser(findUser(current.id)));
}

export function updateRole(req, res) {
  const { id } = req.valid.params;
  if (id === req.user.id) throw badRequest('Vous ne pouvez pas modifier votre propre rôle');

  findUser(id);
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(req.valid.body.role, id);
  res.json(toPublicUser(findUser(id)));
}

export function deleteUser(req, res) {
  const { id } = req.valid.params;
  if (id === req.user.id) throw badRequest('Vous ne pouvez pas supprimer votre propre compte');

  findUser(id);
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.status(204).end();
}
