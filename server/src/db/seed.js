import { seedDatabase } from './seeder.js';

await seedDatabase();
console.log('Base réinitialisée avec les données de démonstration');
