import env from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { registerAutomationListeners } from './automation/engine.js';
import { startWorker } from './automation/worker.js';
import { seedDatabase } from './seed/seedDatabase.js';
import { ensureCompanyProfiles } from './seed/profiles.js';
import { Company } from './models/index.js';
import { backfillAccountStats } from './services/customers.js';

async function main() {
  await connectDB();
  console.log('MongoDB connected');
  if (process.env.SEED_ON_START === 'true') {
    const res = await seedDatabase();
    if (!res.skipped) console.log('Empty database: loaded demo data (password Harmonica@123)');
  }
  // Fill company profiles and personas where missing, and customer tiers for older data. Never overwrites edits.
  const filled = await ensureCompanyProfiles(Company);
  if (filled) console.log(`Added business profiles and personas to ${filled} companies`);
  await backfillAccountStats();
  registerAutomationListeners();
  startWorker(env.automationTickMs);
  createApp().listen(env.port, () => console.log(`Harmonica CRM API on http://localhost:${env.port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
