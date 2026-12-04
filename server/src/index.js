import env from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { registerAutomationListeners } from './automation/engine.js';
import { startWorker } from './automation/worker.js';
import { seedDatabase } from './seed/seedDatabase.js';
import { syncCompanies } from './seed/companies.js';
import { registerCareListeners, refreshAllRelationships } from './services/care.js';
import { Company, Product } from './models/index.js';

async function main() {
  await connectDB();
  console.log('MongoDB connected');
  if (process.env.SEED_ON_START === 'true') {
    const res = await seedDatabase();
    if (!res.skipped) console.log('Empty database: loaded demo data (password Harmonica@123)');
  }
  // Add any group company that is missing and fill in profiles, without touching existing records.
  const sync = await syncCompanies({ Company, Product });
  if (sync.created.length) console.log(`Added companies: ${sync.created.join(', ')}`);
  registerAutomationListeners();
  registerCareListeners();
  // Customer tiers: now, then every 6 hours.
  const refresh = () => refreshAllRelationships().catch((err) => console.error('care: refresh failed', err.message));
  refresh();
  setInterval(refresh, 6 * 3_600_000);
  startWorker(env.automationTickMs);
  createApp().listen(env.port, () => console.log(`Harmonica CRM API on http://localhost:${env.port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
