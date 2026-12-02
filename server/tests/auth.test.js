import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import { startServer } from './helpers.js';

describe('Authentification et utilisateurs', () => {
  let api;
  let adminToken;
  let aliceToken;

  before(async () => {
    api = await startServer();
    adminToken = await api.login('admin');
    aliceToken = await api.login('alice');
  });
  after(() => api.close());

  it('une inscription crée toujours un USER, même si un rôle est envoyé', async () => {
    const res = await api.request('POST', '/auth/register', {
      body: { email: 'pirate@test.fr', password: 'Azerty123', firstName: 'Eve', lastName: 'Pirate', role: 'ADMIN' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'USER');
    assert.equal(res.body.user.passwordHash, undefined);
    assert.equal(res.body.user.password_hash, undefined);
  });

  it('refuse un e-mail déjà utilisé et un mot de passe trop faible', async () => {
    const duplicate = await api.request('POST', '/auth/register', {
      body: { email: 'alice@location.fr', password: 'Azerty123', firstName: 'A', lastName: 'B' },
    });
    assert.equal(duplicate.status, 409);

    const weak = await api.request('POST', '/auth/register', {
      body: { email: 'new@test.fr', password: '123', firstName: 'A', lastName: 'B' },
    });
    assert.equal(weak.status, 400);
    assert.ok(weak.body.details.some((d) => d.field === 'password'));
  });

  it('refuse un mauvais mot de passe avec un message générique', async () => {
    const res = await api.request('POST', '/auth/login', {
      body: { email: 'alice@location.fr', password: 'mauvais' },
    });
    assert.equal(res.status, 401);
  });

  it('refuse les requêtes sans jeton ou avec un jeton falsifié', async () => {
    assert.equal((await api.request('GET', '/auth/me')).status, 401);

    const forged = jwt.sign({ role: 'ADMIN' }, 'mauvais-secret', { subject: '1' });
    assert.equal((await api.request('GET', '/users', { token: forged })).status, 401);
  });

  it('interdit la liste des utilisateurs à un USER', async () => {
    const res = await api.request('GET', '/users', { token: aliceToken });
    assert.equal(res.status, 403);
  });

  it('un admin liste les utilisateurs sans jamais voir les hash', async () => {
    const res = await api.request('GET', '/users?search=alice', { token: adminToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.meta.total, 1);
    assert.ok(res.body.data.every((u) => !('password_hash' in u) && !('passwordHash' in u)));
  });

  it('un USER ne peut pas changer de rôle ni modifier un autre compte', async () => {
    const res = await api.request('PATCH', '/users/2/role', { token: aliceToken, body: { role: 'ADMIN' } });
    assert.equal(res.status, 403);

    // le champ role est ignoré sur /users/me
    const me = await api.request('PATCH', '/users/me', { token: aliceToken, body: { firstName: 'Alicia', role: 'ADMIN' } });
    assert.equal(me.status, 200);
    assert.equal(me.body.firstName, 'Alicia');
    assert.equal(me.body.role, 'USER');
  });

  it('changer de mot de passe exige le mot de passe actuel', async () => {
    const res = await api.request('PATCH', '/users/me', {
      token: aliceToken,
      body: { currentPassword: 'faux', newPassword: 'Nouveau123' },
    });
    assert.equal(res.status, 400);
  });

  it('un admin ne peut ni se rétrograder ni se supprimer', async () => {
    const role = await api.request('PATCH', '/users/1/role', { token: adminToken, body: { role: 'USER' } });
    assert.equal(role.status, 400);
    const del = await api.request('DELETE', '/users/1', { token: adminToken });
    assert.equal(del.status, 400);
  });

  it('un changement de rôle est pris en compte immédiatement', async () => {
    const promote = await api.request('PATCH', '/users/3/role', { token: adminToken, body: { role: 'ADMIN' } });
    assert.equal(promote.body.role, 'ADMIN');
    const bobToken = await api.login('bob');
    assert.equal((await api.request('GET', '/users', { token: bobToken })).status, 200);

    await api.request('PATCH', '/users/3/role', { token: adminToken, body: { role: 'USER' } });
    // même jeton, mais le rôle est relu en base
    assert.equal((await api.request('GET', '/users', { token: bobToken })).status, 403);
  });
});
