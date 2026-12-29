import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { ROLE_KEYS, GRANT_KEYS, GRANTS, GROUP_ROLES } from '../config/roles.js';
import { notify } from '../services/handoffs.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest, forbidden } from '../utils/httpError.js';

const router = Router();

const userInput = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(ROLE_KEYS),
  title: z.string().optional(),
  phone: z.string().optional(),
  territory: z.string().optional(),
  manager: z.string().nullable().optional(),
  companies: z.array(z.string()).optional(),
  active: z.boolean().optional(),
  avatarColor: z.string().optional(),
  targets: z.object({ monthlyRevenue: z.coerce.number().optional(), monthlyDeals: z.coerce.number().optional() }).optional(),
  password: z.string().min(8, 'Use at least 8 characters').optional(),
  grants: z.array(z.enum(GRANT_KEYS)).optional(),
});

/** Only an admin or director may switch extra permissions on or off. */
function checkGrants(actor, grants) {
  if (grants !== undefined && !GROUP_ROLES.includes(actor.role)) throw forbidden('Only an admin or director can change extra permissions');
}

/** Keeps a record of every change to someone's extra permissions, and tells them. */
async function logGrants(user, before, actor) {
  const after = user.grants || [];
  const added = after.filter((g) => !before.includes(g));
  const removed = before.filter((g) => !after.includes(g));
  if (!added.length && !removed.length) return;
  user.grantLog.push({ at: new Date(), by: actor._id, added, removed });
  const names = (list) => list.map((g) => GRANTS[g].label.toLowerCase()).join(', ');
  const body = [added.length && `You can now: ${names(added)}.`, removed.length && `Switched off: ${names(removed)}.`].filter(Boolean).join(' ');
  if (String(user._id) !== String(actor._id)) {
    await notify([user._id], { kind: 'access', title: `${actor.name} changed what you can do in the CRM`, body, link: '/', from: actor._id, severity: 'info' });
  }
}

router.get(
  '/',
  authorize('users', 'read'),
  asyncHandler(async (_req, res) => {
    const users = await User.find().sort('name').populate('manager', 'name').populate('companies', 'name shortName brandColor').populate('grantLog.by', 'name');
    res.json({ data: users, total: users.length });
  }),
);

router.post(
  '/',
  authorize('users', 'create'),
  asyncHandler(async (req, res) => {
    const input = userInput.parse(req.body);
    if (!input.password) throw badRequest('Password is required', { password: 'Required' });
    checkGrants(req.user, input.grants);
    const { password, ...rest } = input;
    const user = new User({ ...rest, manager: rest.manager || undefined });
    await user.setPassword(password);
    await logGrants(user, [], req.user);
    await user.save();
    res.status(201).json(user);
  }),
);

router.patch(
  '/:id',
  authorize('users', 'update'),
  asyncHandler(async (req, res) => {
    const input = userInput.partial().parse(req.body);
    const user = await User.findById(req.params.id);
    if (!user) throw notFound('User');
    // Only admins can change roles or reset passwords.
    if ((input.role && input.role !== user.role) || input.password) {
      if (req.user.role !== 'admin') throw badRequest('Only an admin can change roles or passwords');
    }
    if (String(user._id) === String(req.user._id) && input.active === false) throw badRequest('You cannot disable yourself');
    checkGrants(req.user, input.grants);
    const before = [...(user.grants || [])];
    const { password, ...rest } = input;
    user.set({ ...rest, manager: rest.manager === '' ? null : rest.manager ?? user.manager });
    if (password) await user.setPassword(password);
    await logGrants(user, before, req.user);
    await user.save();
    res.json(user);
  }),
);

export default router;
