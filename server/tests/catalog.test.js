import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from './helpers.js';

describe('Catalogue (catégories et matériel)', () => {
  let api;
  let adminToken;
  let aliceToken;

  before(async () => {
    api = await startServer();
    adminToken = await api.login('admin');
    aliceToken = await api.login('alice');
  });
  after(() => api.close());

  it('le catalogue public masque le matériel retiré et les numéros de série', async () => {
    const res = await api.request('GET', '/equipments?limit=100');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.length > 0);
    assert.ok(res.body.data.every((e) => e.status !== 'RETIRED'));
    assert.ok(res.body.data.every((e) => e.serialNumber === undefined));

    const retired = await api.request('GET', '/equipments?status=RETIRED');
    assert.equal(retired.body.meta.total, 0);
  });

  it('un admin voit tout le parc, numéros de série compris', async () => {
    const res = await api.request('GET', '/equipments?status=RETIRED', { token: adminToken });
    assert.equal(res.body.meta.total, 1);
    assert.ok(res.body.data[0].serialNumber);
  });

  it('pagination, recherche et tri fonctionnent', async () => {
    const res = await api.request('GET', '/equipments?limit=2&page=2&sort=dailyPrice&order=desc');
    assert.equal(res.body.data.length, 2);
    assert.equal(res.body.meta.page, 2);
    assert.ok(res.body.data[0].dailyPrice >= res.body.data[1].dailyPrice);

    const search = await api.request('GET', '/equipments?search=perceuse');
    assert.equal(search.body.meta.total, 1);
  });

  it('refuse une colonne de tri inconnue (pas d’injection dans ORDER BY)', async () => {
    const res = await api.request('GET', '/equipments?sort=name;DROP TABLE users');
    assert.equal(res.status, 400);
  });

  it('seul un admin peut créer, modifier ou supprimer', async () => {
    const payload = { name: 'Drone DJI', serialNumber: 'VID-0100', dailyPrice: 50, categoryId: 2 };
    assert.equal((await api.request('POST', '/equipments', { body: payload })).status, 401);
    assert.equal((await api.request('POST', '/equipments', { token: aliceToken, body: payload })).status, 403);
    assert.equal((await api.request('POST', '/categories', { token: aliceToken, body: { name: 'Test' } })).status, 403);

    const created = await api.request('POST', '/equipments', { token: adminToken, body: payload });
    assert.equal(created.status, 201);
    assert.equal(created.body.status, 'AVAILABLE');

    const id = created.body.id;
    assert.equal((await api.request('PATCH', `/equipments/${id}`, { token: aliceToken, body: { dailyPrice: 0 } })).status, 403);

    const updated = await api.request('PATCH', `/equipments/${id}`, { token: adminToken, body: { dailyPrice: 55 } });
    assert.equal(updated.body.dailyPrice, 55);
    assert.equal(updated.body.name, 'Drone DJI');

    assert.equal((await api.request('DELETE', `/equipments/${id}`, { token: adminToken })).status, 204);
  });

  it('valide les données (numéro de série unique, URL http, catégorie existante)', async () => {
    const duplicate = await api.request('POST', '/equipments', {
      token: adminToken,
      body: { name: 'Copie', serialNumber: 'AUD-0001', dailyPrice: 1, categoryId: 1 },
    });
    assert.equal(duplicate.status, 409);

    const badUrl = await api.request('POST', '/equipments', {
      token: adminToken,
      body: { name: 'Test', serialNumber: 'X-1', dailyPrice: 1, categoryId: 1, imageUrl: 'javascript:alert(1)' },
    });
    assert.equal(badUrl.status, 400);

    const badCategory = await api.request('POST', '/equipments', {
      token: adminToken,
      body: { name: 'Test', serialNumber: 'X-2', dailyPrice: 1, categoryId: 999 },
    });
    assert.equal(badCategory.status, 400);
  });

  it('empêche de supprimer une catégorie qui contient du matériel', async () => {
    const res = await api.request('DELETE', '/categories/1', { token: adminToken });
    assert.equal(res.status, 409);

    const created = await api.request('POST', '/categories', { token: adminToken, body: { name: 'Sport' } });
    assert.equal(created.status, 201);
    assert.equal((await api.request('DELETE', `/categories/${created.body.id}`, { token: adminToken })).status, 204);
  });
});
