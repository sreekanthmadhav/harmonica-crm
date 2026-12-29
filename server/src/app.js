import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import env from './config/env.js';
import { authenticate } from './middleware/auth.js';
import { companyContext } from './middleware/company.js';
import companyRoutes from './routes/companies.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import leadRoutes from './routes/leads.js';
import dealRoutes from './routes/deals.js';
import { accounts, contacts, products, activities, subscriptions } from './routes/records.js';
import callRoutes from './routes/calls.js';
import campaignRoutes from './routes/campaigns.js';
import automationRoutes from './routes/automations.js';
import messageRoutes from './routes/messages.js';
import integrationRoutes from './routes/integrations.js';
import dashboardRoutes from './routes/dashboard.js';
import miscRoutes from './routes/misc.js';
import attentionRoutes from './routes/attention.js';
import scriptRoutes from './routes/scripts.js';
import sampleRoutes from './routes/sample.js';
import importRoutes from './routes/import.js';
import cronRoutes from './routes/cron.js';
import teamRoutes from './routes/team.js';
import { publicSchedule, installSchedule } from './routes/installSchedule.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: env.clientOrigin.split(','), credentials: true }));
  app.use(express.json({ limit: '5mb' }));
  if (env.nodeEnv === 'development') app.use(morgan('dev'));

  app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'harmonica-crm', time: new Date() }));

  app.use('/api/auth', authRoutes);
  app.use('/api/cron', cronRoutes); // its own secret, for scheduled jobs on serverless hosting
  app.use('/api/integrations', integrationRoutes); // has its own auth (webhooks are public)
  app.use('/api/public/schedule', publicSchedule); // customer link, checked by its key

  const api = express.Router();
  api.use(authenticate);
  api.use(companyContext);
  api.use('/companies', companyRoutes);
  api.use('/users', userRoutes);
  api.use('/leads', leadRoutes);
  api.use('/accounts', accounts);
  api.use('/contacts', contacts);
  api.use('/deals', dealRoutes);
  api.use('/activities', activities);
  api.use('/calls', callRoutes);
  api.use('/products', products);
  api.use('/subscriptions', subscriptions);
  api.use('/campaigns', campaignRoutes);
  api.use('/automations', automationRoutes);
  api.use('/messages', messageRoutes);
  api.use('/dashboard', dashboardRoutes);
  api.use('/attention', attentionRoutes);
  api.use('/scripts', scriptRoutes);
  api.use('/sample-data', sampleRoutes);
  api.use('/import', importRoutes);
  api.use('/install-schedule', installSchedule);
  api.use('/', teamRoutes);
  api.use('/', miscRoutes);
  app.use('/api', api);
  app.use('/api', notFoundHandler);

  // In production the API also serves the built React app.
  const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
