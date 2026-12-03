import mongoose from 'mongoose';
import { ZodError } from 'zod';
import env from '../config/env.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Please check the highlighted fields';
    details = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err instanceof ZodError) {
    status = 400;
    message = 'Please check the highlighted fields';
    details = Object.fromEntries(err.issues.map((i) => [i.path.join('.'), i.message]));
  } else if (err.code === 11000) {
    status = 409;
    message = `A record with this ${Object.keys(err.keyValue || {}).join(', ')} already exists`;
  }

  if (status >= 500 && env.nodeEnv !== 'test') console.error(err);
  res.status(status).json({ error: message, details });
}

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Route not found' });
}
