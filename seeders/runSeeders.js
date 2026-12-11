import dotenv from 'dotenv';
dotenv.config();

import Product from '../Models/Product.js';
import { connectDB } from '../config/db.js';
import { seedAdminsAndDemoCompany } from './adminSeeder.js';
import { seedCategories } from './categorySeeder.js';
import { seedProductsAndSuppliers } from './productSeeder.js';

export const seedDatabaseIfEmpty = async () => {
  const count = await Product.countDocuments();
  if (count === 0) {
    console.log('Empty catalog detected — seeding GIFTORA AI demo data...');
    await seedAdminsAndDemoCompany();
    const catMap = await seedCategories();
    await seedProductsAndSuppliers(catMap);
    console.log('GIFTORA AI database seeded successfully.');
  }
};

// Allow direct CLI run: npm run seed
if (process.argv[1]?.endsWith('runSeeders.js')) {
  (async () => {
    await connectDB();
    await seedAdminsAndDemoCompany();
    const catMap = await seedCategories();
    await seedProductsAndSuppliers(catMap);
    console.log('Seed script completed.');
    process.exit(0);
  })();
}
