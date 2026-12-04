import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { ROLE_KEYS } from '../config/roles.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';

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
});

router.get(
  '/',
  authorize('users', 'read'),
  asyncHandler(async (_req, res) => {
    const users = await User.find().sort('name').populate('manager', 'name').populate('companies', 'name shortName brandColor');
    res.json({ data: users, total: users.length });
  }),
);

router.post(
  '/',
  authorize('users', 'create'),
  asyncHandler(async (req, res) => {
    const input = userInput.parse(req.body);
    if (!input.password) throw badRequest('Password is required', { password: 'Required' });
    const { password, ...rest } = input;
    const user = new User({ ...rest, manager: rest.manager || undefined });
    await user.setPassword(password);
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
    const { password, ...rest } = input;
    user.set({ ...rest, manager: rest.manager === '' ? null : rest.manager ?? user.manager });
    if (password) await user.setPassword(password);
    await user.save();
    res.json(user);
  }),
);

export default router;
