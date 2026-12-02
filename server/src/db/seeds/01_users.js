import bcrypt from 'bcryptjs';

export const DEMO_PASSWORDS = { admin: 'Admin123!', user: 'User1234!' };

export default function seedUsers(db) {
  const adminHash = bcrypt.hashSync(DEMO_PASSWORDS.admin, 10);
  const userHash = bcrypt.hashSync(DEMO_PASSWORDS.user, 10);
  const insert = db.prepare(
    'INSERT INTO users (email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, ?, ?)',
  );

  insert.run('admin@location.fr', adminHash, 'Camille', 'Martin', 'ADMIN');
  insert.run('alice@location.fr', userHash, 'Alice', 'Durand', 'USER');
  insert.run('bob@location.fr', userHash, 'Bob', 'Leroy', 'USER');
}
