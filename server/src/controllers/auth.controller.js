import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config.js';
import { db } from '../db/index.js';
import { conflict, unauthorized } from '../utils/httpError.js';
import { toPublicUser } from '../utils/toPublicUser.js';

export const passwordSchema = z
  .string()
  .min(8)
  .max(72)
  .regex(/[A-Za-z]/, 'Le mot de passe doit contenir au moins une lettre')
  .regex(/\d/, 'Le mot de passe doit contenir au moins un chiffre');

// Le rôle n'est volontairement pas dans le schéma : une inscription crée toujours un USER
export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: passwordSchema,
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(72),
});

// Évite de révéler par le temps de réponse si un e-mail existe
const DUMMY_HASH = bcrypt.hashSync('mot-de-passe-factice', 10);

function signToken(user) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  });
}

export async function register(req, res) {
  const { email, password, firstName, lastName } = req.valid.body;

  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw conflict('Cette adresse e-mail est déjà utilisée');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { lastInsertRowid } = db
    .prepare(
      "INSERT INTO users (email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, ?, 'USER')",
    )
    .run(email, passwordHash, firstName, lastName);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(lastInsertRowid);
  res.status(201).json({ token: signToken(user), user: toPublicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  const valid = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !valid) throw unauthorized('E-mail ou mot de passe incorrect');

  res.json({ token: signToken(user), user: toPublicUser(user) });
}

export function me(req, res) {
  res.json(toPublicUser(req.user));
}
