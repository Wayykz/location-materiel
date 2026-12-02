// Base SQLite en mémoire : les tests ne touchent jamais au fichier de dev
process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-de-test';

const { seedDatabase } = await import('../src/db/seeder.js');
const { createApp } = await import('../src/app.js');

export const ACCOUNTS = {
  admin: { email: 'admin@location.fr', password: 'Admin123!' },
  alice: { email: 'alice@location.fr', password: 'User1234!' },
  bob: { email: 'bob@location.fr', password: 'User1234!' },
};

export async function startServer() {
  await seedDatabase();
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  async function request(method, path, { token, body } = {}) {
    const response = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  async function login(account) {
    const { body } = await request('POST', '/auth/login', { body: ACCOUNTS[account] });
    return body.token;
  }

  return { request, login, close: () => new Promise((resolve) => server.close(resolve)) };
}
