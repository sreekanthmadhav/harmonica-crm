import env from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { registerAutomationListeners } from './automation/engine.js';
import { startWorker } from './automation/worker.js';
import { startupJobs } from './startup.js';
import { refreshAllAccounts } from './services/customers.js';

async function main() {
  await connectDB();
  console.log('MongoDB connected');
  await startupJobs();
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
