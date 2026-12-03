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
  next();
});

export const authorize = (resource, action) => (req, _res, next) => {
  if (!can(req.user.role, resource, action)) return next(forbidden());
  next();
};

/**
 * Returns a Mongo filter that limits records to what the user may see.
 * 'all' -> {}, 'team' -> owner in [me + direct reports], 'own' -> owner = me.
 */
export async function scopeFilter(user, ownerKey = 'owner') {
  const scope = ROLES[user.role]?.scope || 'own';
  if (scope === 'all') return {};
  if (scope === 'team') {
    const reports = await User.find({ manager: user._id }).distinct('_id');
    return { [ownerKey]: { $in: [user._id, ...reports] } };
  }
  return { [ownerKey]: user._id };
}
