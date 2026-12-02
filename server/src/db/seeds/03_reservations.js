import { addDays, countDays, today } from '../../utils/dates.js';

export default function seedReservations(db) {
  const userId = (email) => db.prepare('SELECT id FROM users WHERE email = ?').get(email).id;
  const equipment = (serial) => db.prepare('SELECT * FROM equipments WHERE serial_number = ?').get(serial);

  const admin = userId('admin@location.fr');
  const alice = userId('alice@location.fr');
  const bob = userId('bob@location.fr');
  const now = today();

  const insertReservation = db.prepare(
    `INSERT INTO reservations (user_id, equipment_id, start_date, end_date, status, total_price, user_comment, admin_comment)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertLog = db.prepare(
    `INSERT INTO usage_logs (equipment_id, reservation_id, author_id, type, item_condition, note)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  function reserve(user, serial, startOffset, endOffset, status, userComment = '', adminComment = '') {
    const item = equipment(serial);
    const start = addDays(now, startOffset);
    const end = addDays(now, endOffset);
    const total = countDays(start, end) * item.daily_price;
    const { lastInsertRowid } = insertReservation.run(
      user, item.id, start, end, status, total, userComment, adminComment,
    );
    return { id: Number(lastInsertRowid), equipmentId: item.id };
  }

  // Alice : une réservation validée qui commence aujourd'hui (prête à être remise)
  reserve(alice, 'AUD-0001', 0, 2, 'APPROVED', 'Pour un anniversaire', 'Retrait à l’accueil');
  // Alice : une demande en attente et une annulée
  reserve(alice, 'VID-0001', 5, 7, 'PENDING', 'Tournage d’un court-métrage');
  reserve(alice, 'INF-0001', 10, 12, 'CANCELLED');

  // Bob : une location en cours, une demande en attente et une location terminée
  const drill = reserve(bob, 'OUT-0001', -2, 1, 'IN_PROGRESS', 'Montage de meubles');
  insertLog.run(drill.equipmentId, drill.id, admin, 'CHECKOUT', 'GOOD', 'Deux batteries chargées');

  reserve(bob, 'EVT-0001', 3, 4, 'PENDING', 'Fête de quartier');

  const projector = reserve(bob, 'VID-0002', -15, -12, 'RETURNED');
  insertLog.run(projector.equipmentId, projector.id, admin, 'CHECKOUT', 'GOOD', '');
  insertLog.run(projector.equipmentId, projector.id, bob, 'INCIDENT', null, 'Le ventilateur fait un bruit anormal');
  insertLog.run(projector.equipmentId, projector.id, admin, 'RETURN', 'WORN', 'Rendu complet, filtre à nettoyer');

  // Maintenance sur la table de mixage
  const mixer = equipment('AUD-0003');
  insertLog.run(mixer.id, null, admin, 'MAINTENANCE', 'DAMAGED', 'Potentiomètre du canal 3 à remplacer');
}
