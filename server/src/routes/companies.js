import { Router } from 'express';
import { Company } from '../models/index.js';
import { slugKey } from '../models/Company.js';
import { authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/httpError.js';

const router = Router();

const FIELDS = ['name', 'shortName', 'domain', 'website', 'tagline', 'description', 'brandColor', 'logoUrl', 'email', 'phone', 'gstin', 'currency', 'pipeline', 'useCases', 'sortOrder', 'active', 'profile', 'terms', 'leadSources', 'industries', 'fields', 'delivery'];
const pick = (body) => {
  const out = Object.fromEntries(FIELDS.filter((k) => k in body).map((k) => [k, body[k]]));
  if (out.pipeline) out.pipeline = out.pipeline.filter((s) => s.label).map((s) => ({ ...s, key: s.key || slugKey(s.label) }));
  if (out.profile && typeof out.profile === 'object') {
    const personas = Array.isArray(out.profile.personas) ? out.profile.personas : [];
    const seen = new Set();
    out.profile = {
      ...out.profile,
      personas: personas.filter((p) => p?.name).map((p) => ({ audience: 'buyer', ...p, key: p.key || slugKey(p.name) })).filter((p) => !seen.has(p.key) && seen.add(p.key)),
    };
  }
  if (out.domain) out.domain = out.domain.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
  return out;
};

/** Companies the signed-in user can work in (inactive ones only for managers). */
router.get(
  '/',
  authorize('companies', 'read'),
  asyncHandler(async (req, res) => {
    const filter = req.query.includeInactive === 'true' && ['director', 'admin'].includes(req.user.role) ? {} : { _id: { $in: req.companyIds } };
    const data = await Company.find(filter).sort('sortOrder name');
    res.json({ data, total: data.length });
  }),
);

router.post(
  '/',
  authorize('companies', 'create'),
  asyncHandler(async (req, res) => {
    res.status(201).json(await Company.create(pick(req.body)));
  }),
);

router.patch(
  '/:id',
  authorize('companies', 'update'),
  asyncHandler(async (req, res) => {
    const c = await Company.findById(req.params.id);
    if (!c) throw notFound('Company');
    c.set(pick(req.body));
    await c.save();
    res.json(c);
  }),
);

export default router;
