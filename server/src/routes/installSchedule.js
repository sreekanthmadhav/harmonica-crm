import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import env from '../config/env.js';
import { INSTALL_SITES, siteNodes } from '../config/installSites.js';
import { InstallSlot } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError, badRequest, notFound } from '../utils/httpError.js';

/** The key in a site's public link. Derived from JWT_SECRET, so nothing secret is stored in the repo. */
export function siteKey(site) {
  return crypto.createHmac('sha256', env.jwtSecret).update(`install-schedule:${site}`).digest('base64url').slice(0, 22);
}

function checkKey(site, key) {
  const want = Buffer.from(siteKey(site));
  const got = Buffer.from(String(key || ''));
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

function loadSite(name) {
  const site = Object.hasOwn(INSTALL_SITES, name) ? INSTALL_SITES[name] : null;
  if (!site) throw notFound('Site');
  return site;
}

const slotFields = (s) => ({ substation: s.substation, meter: s.meter, name: s.name || '', date: s.date, time: s.time, shutdown: s.shutdown, note: s.note, filledBy: s.filledBy, updatedAt: s.updatedAt });

// ---------- public: the link the customer's substation in-charges fill in ----------
export const publicSchedule = Router();
publicSchedule.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

function guard(req) {
  const site = loadSite(req.params.site);
  if (!checkKey(req.params.site, req.query.k)) throw new HttpError(403, 'This link is not valid. Please ask Harmonica for a new one.');
  return site;
}

publicSchedule.get(
  '/:site',
  asyncHandler(async (req, res) => {
    const site = guard(req);
    const slots = await InstallSlot.find({ site: req.params.site }).lean();
    res.json({ site: { name: site.name, title: site.title, substations: site.substations }, slots: slots.map(slotFields) });
  }),
);

const str = (max) => z.string().trim().max(max).optional().default('');
const saveSchema = z.object({
  substation: z.string(),
  filledBy: z.object({ name: str(80), designation: str(80), phone: str(30) }).optional().default({}),
  slots: z.array(z.object({
    meter: z.string(),
    name: str(80),
    date: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Date must be YYYY-MM-DD').optional().default(''),
    time: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, 'Time must be HH:MM').optional().default(''),
    shutdown: z.boolean().optional().default(false),
    note: str(500),
  })).max(60),
});

publicSchedule.post(
  '/:site',
  asyncHandler(async (req, res) => {
    const site = guard(req);
    const parsed = saveSchema.safeParse(req.body);
    if (!parsed.success) throw badRequest('Please check the dates and times', parsed.error.flatten());
    const { substation, filledBy, slots } = parsed.data;
    const sub = site.substations.find((s) => s.key === substation);
    if (!sub) throw badRequest('Unknown substation');
    const drawn = new Map(sub.groups.flatMap((g) => g.nodes.map((n) => [n.id, n.name])));
    const bad = slots.find((s) => !drawn.has(s.meter));
    if (bad) throw badRequest(`Unknown meter point ${bad.meter}`);
    await Promise.all(slots.map((s) => InstallSlot.findOneAndUpdate(
      { site: req.params.site, substation, meter: s.meter },
      { $set: { name: s.name && s.name !== drawn.get(s.meter) ? s.name : '', date: s.date, time: s.time, shutdown: s.shutdown, note: s.note, filledBy } },
      { upsert: true, new: true },
    )));
    const saved = await InstallSlot.find({ site: req.params.site, substation }).lean();
    res.json({ ok: true, slots: saved.map(slotFields) });
  }),
);

// ---------- signed in: the team's view of what came back ----------
export const installSchedule = Router();
installSchedule.use(authorize('deals', 'read'));

installSchedule.get(
  '/',
  asyncHandler(async (_req, res) => {
    const out = [];
    for (const [key, site] of Object.entries(INSTALL_SITES)) {
      const total = siteNodes(site).length;
      const scheduled = await InstallSlot.countDocuments({ site: key, date: { $ne: '' } });
      out.push({ key, name: site.name, total, scheduled, link: `/schedule/${key}?k=${siteKey(key)}` });
    }
    res.json({ data: out });
  }),
);

installSchedule.get(
  '/:site',
  asyncHandler(async (req, res) => {
    const site = loadSite(req.params.site);
    const slots = await InstallSlot.find({ site: req.params.site }).lean();
    const byKey = new Map(slots.map((s) => [`${s.substation}:${s.meter}`, s]));
    const nodes = siteNodes(site).map((n) => ({ ...n, slot: byKey.has(`${n.substation}:${n.meter}`) ? slotFields(byKey.get(`${n.substation}:${n.meter}`)) : null }));
    res.json({ key: req.params.site, name: site.name, substations: site.substations.map(({ key, name, spec }) => ({ key, name, spec })), nodes, link: `/schedule/${req.params.site}?k=${siteKey(req.params.site)}` });
  }),
);
