import { seedDatabase } from './seed/seedDatabase.js';
import { syncCompanies, addStarterScripts } from './seed/companies.js';
import { Company, Product, Deal, Lead, CallScript, Campaign, Automation } from './models/index.js';
import { migrateSimplifiedFlow } from './services/salesFlow.js';
import { migrateLegacyCustomerFields } from './services/customers.js';

/** One-time jobs after connecting to the database. Every step is safe to run again. */
export async function startupJobs({ log = console.log } = {}) {
  if (process.env.SEED_ON_START === 'true') {
    const res = await seedDatabase();
    if (!res.skipped) log('Empty database: loaded demo data (password Harmonica@123)');
  }
  // Add any missing group company and fill missing profile sections. Never deletes or overwrites edits.
  const sync = await syncCompanies({ Company, Product, Deal, Lead });
  if (sync.created.length) log(`Added companies: ${sync.created.join(', ')}`);
  if (sync.updated.length) log(`Filled profiles for: ${sync.updated.join(', ')}`);
  const scripts = await addStarterScripts({ Company, Product, CallScript });
  if (scripts.length) log(`Added starter call scripts for: ${scripts.join(', ')}`);
  await migrateLegacyCustomerFields();
  await migrateSimplifiedFlow({ Campaign, Automation, log });
}
