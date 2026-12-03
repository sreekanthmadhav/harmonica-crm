import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { seedDatabase } from './seedDatabase.js';

const force = process.argv.includes('--force') || process.env.SEED_FORCE === 'true';

connectDB()
  .then(async () => {
    const result = await seedDatabase({ force });
    console.log(result.skipped ? 'Database already has users; run with --force to wipe and reseed.' : 'Seeded demo data:', result.counts || '');
    if (!result.skipped) console.log('\nLog in with any of these (password: Harmonica@123):\n' + result.logins.join('\n'));
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
