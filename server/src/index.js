import { createApp } from './app.js';
import { config } from './config.js';
import { db, migrate } from './db/index.js';
import { seedDatabase } from './db/seeder.js';

migrate();

const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
if (count === 0) {
  await seedDatabase();
  console.log('Base vide : données de démonstration insérées');
}

createApp().listen(config.port, () => {
  console.log(`API démarrée sur http://localhost:${config.port}`);
});
