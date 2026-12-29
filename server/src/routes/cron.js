import { Router } from 'express';
import { processDueMessages, checkRenewals } from '../automation/worker.js';
import { refreshAllAccounts } from '../services/customers.js';
import { runEscalations } from '../services/handoffs.js';

/**
 * The always-on worker's jobs, for hosting without a long-running process (Vercel).
 * Call GET /api/cron/tick every few minutes with  Authorization: Bearer <CRON_SECRET>
 * (Vercel Cron sends this header itself when CRON_SECRET is set).
 */
const router = Router();

router.get('/tick', async (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(503).json({ error: 'Set CRON_SECRET to use the scheduled jobs' });
  const given = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || req.query.key;
  if (given !== secret) return res.status(401).json({ error: 'Not allowed' });
  try {
    const sent = await processDueMessages(200);
    const renewals = await checkRenewals();
    const alerts = await runEscalations();
    const accounts = req.query.tiers === 'false' ? 0 : await refreshAllAccounts();
    res.json({ ok: true, sent, renewals, alerts, accounts: typeof accounts === 'number' ? accounts : undefined, at: new Date() });
  } catch (err) {
    next(err);
  }
});

export default router;
