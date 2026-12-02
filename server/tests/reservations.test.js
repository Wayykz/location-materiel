import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { addDays, today } from '../src/utils/dates.js';
import { startServer } from './helpers.js';

describe('Réservations et suivi d’usage', () => {
  let api;
  let adminToken;
  let aliceToken;
  let bobToken;
  let micId;

  before(async () => {
    api = await startServer();
    adminToken = await api.login('admin');
    aliceToken = await api.login('alice');
    bobToken = await api.login('bob');
    const { body } = await api.request('GET', '/equipments?search=Micro');
    micId = body.data[0].id;
  });
  after(() => api.close());

  it('crée une réservation au nom de l’utilisateur connecté (userId ignoré)', async () => {
    const res = await api.request('POST', '/reservations', {
      token: aliceToken,
      body: { equipmentId: micId, startDate: addDays(today(), 1), endDate: addDays(today(), 3), userId: 3, status: 'APPROVED' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'alice@location.fr');
    assert.equal(res.body.status, 'PENDING');
    assert.equal(res.body.totalPrice, 36);
  });

  it('refuse une période qui chevauche une réservation existante', async () => {
    const res = await api.request('POST', '/reservations', {
      token: bobToken,
      body: { equipmentId: micId, startDate: addDays(today(), 3), endDate: addDays(today(), 4) },
    });
    assert.equal(res.status, 409);
  });

  it('refuse des dates invalides ou passées', async () => {
    const past = await api.request('POST', '/reservations', {
      token: bobToken,
      body: { equipmentId: micId, startDate: addDays(today(), -1), endDate: today() },
    });
    assert.equal(past.status, 400);

    const reversed = await api.request('POST', '/reservations', {
      token: bobToken,
      body: { equipmentId: micId, startDate: addDays(today(), 9), endDate: addDays(today(), 8) },
    });
    assert.equal(reversed.status, 400);
  });

  it('un utilisateur ne voit que ses propres réservations', async () => {
    const res = await api.request('GET', '/reservations?limit=100&userId=3', { token: aliceToken });
    assert.equal(res.status, 200);
    assert.ok(res.body.data.length > 0);
    assert.ok(res.body.data.every((r) => r.user.email === 'alice@location.fr'));
  });

  it('accéder ou agir sur la réservation d’un autre renvoie 404', async () => {
    const { body } = await api.request('GET', '/reservations?limit=100', { token: bobToken });
    const bobReservation = body.data[0];

    assert.equal((await api.request('GET', `/reservations/${bobReservation.id}`, { token: aliceToken })).status, 404);
    assert.equal((await api.request('PATCH', `/reservations/${bobReservation.id}/cancel`, { token: aliceToken })).status, 404);
    assert.equal((await api.request('GET', `/reservations/${bobReservation.id}/logs`, { token: aliceToken })).status, 404);
    assert.equal(
      (await api.request('POST', `/reservations/${bobReservation.id}/incidents`, { token: aliceToken, body: { note: 'Je casse tout' } })).status,
      404,
    );
  });

  it('un USER ne peut pas valider, remettre ou clôturer une réservation', async () => {
    const { body } = await api.request('GET', '/reservations?status=PENDING', { token: aliceToken });
    const id = body.data[0].id;
    assert.equal((await api.request('PATCH', `/reservations/${id}/status`, { token: aliceToken, body: { status: 'APPROVED' } })).status, 403);
    assert.equal((await api.request('POST', `/reservations/${id}/checkout`, { token: aliceToken, body: {} })).status, 403);
    assert.equal((await api.request('GET', '/usage-logs', { token: aliceToken })).status, 403);
  });

  it('les disponibilités publiques ne révèlent pas qui a réservé', async () => {
    const res = await api.request('GET', `/equipments/${micId}/availability`);
    assert.equal(res.status, 200);
    assert.ok(res.body.bookedPeriods.length >= 1);
    for (const period of res.body.bookedPeriods) {
      assert.deepEqual(Object.keys(period).sort(), ['endDate', 'startDate']);
    }
  });

  it('cycle complet : validation, remise, incident, retour endommagé', async () => {
    const created = await api.request('POST', '/reservations', {
      token: bobToken,
      body: { equipmentId: micId, startDate: today(), endDate: today() },
    });
    assert.equal(created.status, 201);
    const id = created.body.id;

    const approved = await api.request('PATCH', `/reservations/${id}/status`, {
      token: adminToken,
      body: { status: 'APPROVED', adminComment: 'OK' },
    });
    assert.equal(approved.body.status, 'APPROVED');

    const checkout = await api.request('POST', `/reservations/${id}/checkout`, { token: adminToken, body: {} });
    assert.equal(checkout.body.status, 'IN_PROGRESS');

    const incident = await api.request('POST', `/reservations/${id}/incidents`, {
      token: bobToken,
      body: { note: 'La bonnette est déchirée' },
    });
    assert.equal(incident.status, 201);

    const returned = await api.request('POST', `/reservations/${id}/return`, {
      token: adminToken,
      body: { condition: 'DAMAGED', note: 'Grille enfoncée' },
    });
    assert.equal(returned.body.status, 'RETURNED');

    const logs = await api.request('GET', `/reservations/${id}/logs`, { token: bobToken });
    assert.deepEqual(logs.body.data.map((l) => l.type), ['CHECKOUT', 'INCIDENT', 'RETURN']);
    assert.ok(logs.body.data.every((l) => l.author === undefined));

    const equipment = await api.request('GET', `/equipments/${micId}`);
    assert.equal(equipment.body.status, 'MAINTENANCE');
  });

  it('un admin enregistre une maintenance et remet le matériel en service', async () => {
    const res = await api.request('POST', '/usage-logs', {
      token: adminToken,
      body: { equipmentId: micId, note: 'Grille remplacée', condition: 'GOOD', equipmentStatus: 'AVAILABLE' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.type, 'MAINTENANCE');

    const equipment = await api.request('GET', `/equipments/${micId}`);
    assert.equal(equipment.body.status, 'AVAILABLE');
  });

  it('on ne peut pas supprimer un matériel qui a un historique', async () => {
    const res = await api.request('DELETE', `/equipments/${micId}`, { token: adminToken });
    assert.equal(res.status, 409);
  });

  it('annulation par le propriétaire uniquement dans les bons statuts', async () => {
    const { body } = await api.request('GET', '/reservations?status=PENDING', { token: aliceToken });
    const id = body.data[0].id;
    const cancel = await api.request('PATCH', `/reservations/${id}/cancel`, { token: aliceToken });
    assert.equal(cancel.body.status, 'CANCELLED');
    assert.equal((await api.request('PATCH', `/reservations/${id}/cancel`, { token: aliceToken })).status, 409);
  });
});
