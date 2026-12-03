import env from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { registerAutomationListeners } from './automation/engine.js';
import { startWorker } from './automation/worker.js';
import { seedDatabase } from './seed/seedDatabase.js';

async function main() {
  await connectDB();
  console.log('MongoDB connected');
  if (process.env.SEED_ON_START === 'true') {
    const res = await seedDatabase();
    if (!res.skipped) console.log('Empty database: loaded demo data (password Harmonica@123)');
  }
  registerAutomationListeners();
  startWorker(env.automationTickMs);
  createApp().listen(env.port, () => console.log(`Harmonica CRM API on http://localhost:${env.port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
