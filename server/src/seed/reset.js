/**
 * Wipe ALL CRM data (users, leads, deals, products, everything) and create one admin login.
 *
 *   ADMIN_EMAIL=you@company.com ADMIN_NAME="Your Name" ADMIN_PASSWORD='...' npm run reset -w server -- --yes
 *
 * Without ADMIN_PASSWORD a random password is generated and printed once.
 * The group companies and their product/service lists (seed/companies.js) are recreated; pass --no-companies to skip.
 */
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User, Company, Product } from '../models/index.js';
import { createCompanies, COMPANIES } from './companies.js';

if (!process.argv.includes('--yes')) {
  console.error('This deletes every record in the CRM database. Re-run with --yes to confirm.');
  process.exit(1);
}

const email = (process.env.ADMIN_EMAIL || 'admin@harmonica.local').toLowerCase();
const name = process.env.ADMIN_NAME || 'Administrator';
const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');

try {
  await connectDB();
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  for (const c of collections) await db.collection(c.name).deleteMany({});
  if (!process.argv.includes('--no-companies')) {
    await createCompanies({ Company, Product });
    console.log(`Created companies: ${COMPANIES.map((c) => c.name).join(', ')} (with their product lists; prices of 0 = to fill in)`);
  }
  const admin = new User({ name, email, role: 'admin', title: 'CRM Administrator' });
  await admin.setPassword(password);
  await admin.save();
  console.log(`Cleared ${collections.length} collections.`);
  console.log(`Admin login: ${email}`);
  if (!process.env.ADMIN_PASSWORD) console.log(`Temporary password: ${password}  (change it under Profile after signing in)`);
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
