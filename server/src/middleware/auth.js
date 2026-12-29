import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { can, ROLES } from '../config/roles.js';
import { User } from '../models/index.js';
import { HttpError, forbidden } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

/** Verifies the Bearer token and loads the user (role is always read fresh from the DB). */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Please sign in');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, 'Session expired, please sign in again');
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.active) throw new HttpError(401, 'Account disabled or not found');
  req.user = user;
  await markSeen(user);
  next();
});

export const authorize = (resource, action) => (req, _res, next) => {
  if (!can(req.user.role, resource, action)) return next(forbidden());
  next();
};

/**
 * Returns a Mongo filter that limits records to what the user may see.
 * 'all' -> {}, 'team' -> owner in [me + direct reports], 'own' -> owner = me.
 * shared: also the leads and deals the user (or their reports) was brought onto (their `team`),
 * e.g. a call handed to the technical team or the CTO. Wrapped in $and so it never clashes with a search $or.
 */
export async function scopeFilter(user, ownerKey = 'owner', { shared = false } = {}) {
  const scope = ROLES[user.role]?.scope || 'own';
  if (scope === 'all') return {};
  const ids = scope === 'team' ? [user._id, ...(await User.find({ manager: user._id }).distinct('_id'))] : [user._id];
  const own = { [ownerKey]: ids.length > 1 ? { $in: ids } : user._id };
  if (!shared) return own;
  return { $and: [{ $or: [own, { team: { $in: ids } }] }] };
}

/** Scope for leads and deals: own records plus the ones the user was brought onto. */
export const recordScope = (user) => scopeFilter(user, 'owner', { shared: true });

const SEEN_EVERY = 5 * 60_000;
/** Remember when each person last used the CRM, at most every few minutes. */
export async function markSeen(user) {
  const now = Date.now();
  if (user.lastSeenAt && now - new Date(user.lastSeenAt).getTime() < SEEN_EVERY) return;
  user.lastSeenAt = new Date(now);
  await User.updateOne({ _id: user._id }, { $set: { lastSeenAt: user.lastSeenAt } });
}
