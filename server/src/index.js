import env from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { registerAutomationListeners } from './automation/engine.js';
import { startWorker } from './automation/worker.js';
import { seedDatabase } from './seed/seedDatabase.js';
import { syncCompanies, addStarterScripts } from './seed/companies.js';
import { Company, Product, Deal, Lead, CallScript } from './models/index.js';
import { refreshAllAccounts, migrateLegacyCustomerFields } from './services/customers.js';

async function main() {
  await connectDB();
  console.log('MongoDB connected');
  if (process.env.SEED_ON_START === 'true') {
    const res = await seedDatabase();
    if (!res.skipped) console.log('Empty database: loaded demo data (password Harmonica@123)');
  }
  // Add any missing group company and fill missing profile sections. Never deletes or overwrites edits.
  const sync = await syncCompanies({ Company, Product, Deal, Lead });
  if (sync.created.length) console.log(`Added companies: ${sync.created.join(', ')}`);
  if (sync.updated.length) console.log(`Filled profiles for: ${sync.updated.join(', ')}`);
  const scripts = await addStarterScripts({ Company, Product, CallScript });
  if (scripts.length) console.log(`Added starter call scripts for: ${scripts.join(', ')}`);
  await migrateLegacyCustomerFields();
  // Customer tiers and dormant flags: now, then every 6 hours.
  const refresh = () => refreshAllAccounts().catch((err) => console.error('customer tiers: refresh failed', err.message));
  await refresh();
  setInterval(refresh, 6 * 3_600_000).unref();
  registerAutomationListeners();
  startWorker(env.automationTickMs);
  createApp().listen(env.port, () => console.log(`Harmonica CRM API on http://localhost:${env.port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
