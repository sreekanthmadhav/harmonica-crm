import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { User } from '../models/index.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { ROLES, permissionsFor, scopeOf } from '../config/roles.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError, badRequest } from '../utils/httpError.js';

const router = Router();

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

const sessionPayload = (user) => ({
  // companies the user can access are loaded by the client from /api/companies
  user,
  // The role as it applies to this person: extra permissions can widen which records they see.
  role: { ...ROLES[user.role], scope: scopeOf(user) },
  permissions: permissionsFor(user),
});

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await user.checkPassword(password))) throw new HttpError(401, 'Email or password is incorrect');
    if (!user.active) throw new HttpError(403, 'This account has been disabled');
    user.lastLoginAt = new Date();
    await user.save();
    res.json({ token: signToken(user), ...sessionPayload(user) });
  }),
);

router.get('/me', authenticate, (req, res) => res.json(sessionPayload(req.user)));

router.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = z
      .object({ currentPassword: z.string(), newPassword: z.string().min(8, 'Use at least 8 characters') })
      .parse(req.body);
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!(await user.checkPassword(currentPassword))) throw badRequest('Current password is incorrect');
    await user.setPassword(newPassword);
    await user.save();
    res.json({ ok: true });
  }),
);

export default router;
