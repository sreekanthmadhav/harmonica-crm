/**
 * Entry point for serverless hosting (Vercel): the same Express app, without the always-on worker.
 * The follow-up worker, renewal check and customer-tier refresh run from GET /api/cron/tick instead
 * (Vercel Cron, or any scheduler that calls it with the CRON_SECRET).
 */
import { waitUntil } from '@vercel/functions';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { registerAutomationListeners } from './automation/engine.js';
import { settle } from './services/events.js';
import { startupJobs } from './startup.js';

let ready;
function init() {
  if (!ready) {
    ready = (async () => {
      await connectDB();
      await startupJobs();
      registerAutomationListeners();
    })().catch((err) => {
      ready = null; // try again on the next request
      throw err;
    });
  }
  return ready;
}

const app = createApp();

export default async function handler(req, res) {
  try {
    await init();
  } catch (err) {
    console.error('start-up failed', err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'The CRM could not reach its database. Check MONGO_URI and Atlas network access.' }));
  }
  // Automations started by this request finish before the function is frozen.
  res.on('finish', () => waitUntil(settle()));
  return app(req, res);
}
