const CATEGORIES = [
  ['Audio', 'Enceintes, micros et tables de mixage'],
  ['Vidéo', 'Caméras, vidéoprojecteurs et éclairage'],
  ['Informatique', 'Ordinateurs portables, tablettes et accessoires'],
  ['Outillage', 'Outils électroportatifs pour le bricolage'],
  ['Événementiel', 'Tentes, tables et matériel de réception'],
];

// [nom, catégorie, n° de série, prix/jour, statut, description]
const EQUIPMENTS = [
  ['Enceinte JBL PartyBox 310', 'Audio', 'AUD-0001', 25, 'AVAILABLE', 'Enceinte Bluetooth 240 W avec jeux de lumière, autonomie 18 h.'],
  ['Micro sans fil Shure BLX24', 'Audio', 'AUD-0002', 12, 'AVAILABLE', 'Micro main HF avec récepteur, idéal pour conférences.'],
  ['Table de mixage Yamaha MG10XU', 'Audio', 'AUD-0003', 18, 'MAINTENANCE', '10 canaux, effets intégrés, interface USB.'],
  ['Caméra Sony FX30', 'Vidéo', 'VID-0001', 60, 'AVAILABLE', 'Caméra cinéma Super 35, livrée avec deux batteries.'],
  ['Vidéoprojecteur Epson EH-TW7100', 'Vidéo', 'VID-0002', 35, 'AVAILABLE', 'Projecteur 4K PRO-UHD, 3000 lumens.'],
  ['Kit éclairage LED Godox', 'Vidéo', 'VID-0003', 20, 'AVAILABLE', 'Deux panneaux LED bicolores avec pieds et diffuseurs.'],
  ['MacBook Pro 14"', 'Informatique', 'INF-0001', 45, 'AVAILABLE', 'Puce M3 Pro, 18 Go de RAM, 512 Go SSD.'],
  ['iPad Air 11"', 'Informatique', 'INF-0002', 20, 'AVAILABLE', 'Avec Apple Pencil et étui clavier.'],
  ['Ancien PC portable Dell', 'Informatique', 'INF-0099', 5, 'RETIRED', 'Retiré du parc (batterie hors service).'],
  ['Perceuse visseuse Makita', 'Outillage', 'OUT-0001', 10, 'AVAILABLE', '18 V, deux batteries, coffret de forets.'],
  ['Scie sauteuse Bosch', 'Outillage', 'OUT-0002', 9, 'AVAILABLE', 'Scie pendulaire 650 W avec lames bois et métal.'],
  ['Barnum pliant 3x6 m', 'Événementiel', 'EVT-0001', 40, 'AVAILABLE', 'Tente de réception avec quatre parois latérales.'],
];

export default function seedCatalog(db) {
  const insertCategory = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
  const categoryIds = {};
  for (const [name, description] of CATEGORIES) {
    categoryIds[name] = Number(insertCategory.run(name, description).lastInsertRowid);
  }

  const insertEquipment = db.prepare(
    `INSERT INTO equipments (name, category_id, serial_number, daily_price, status, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  for (const [name, category, serial, price, status, description] of EQUIPMENTS) {
    insertEquipment.run(name, categoryIds[category], serial, price, status, description);
  }
}
