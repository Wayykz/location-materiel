import path from 'node:path';

const env = process.env;
const serverRoot = path.resolve(import.meta.dirname, '..');

if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
  throw new Error('La variable JWT_SECRET est obligatoire en production');
}

export const config = {
  port: Number(env.PORT) || 3000,
  dbPath:
    env.DB_PATH === ':memory:'
      ? ':memory:'
      : path.resolve(serverRoot, env.DB_PATH || 'data/location.db'),
  jwtSecret: env.JWT_SECRET || 'dev-secret-a-changer',
  jwtExpiresIn: env.JWT_EXPIRES_IN || '2h',
  clientUrl: env.CLIENT_URL || 'http://localhost:5173',
};
