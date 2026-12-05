# Kabani Group CRM

One sales and marketing CRM for the Kabani Tech group of companies:

| Company | Domain | Sells |
|---|---|---|
| Kabani Tech | kabanitech.com | Product design & engineering, embedded, PCB, prototyping, pilot builds, custom software, MedTech |
| Harmonica Energy | harmonicaenergy.com | Energy & asset monitoring hardware, platform subscriptions, setup and audit services |
| OneIQ | oneiq.xyz | HR / attendance / payroll SaaS plans and the AT100 attendance terminal |
| Eventribe | eventribe.in | Event pages, QR ticketing and check-in |

A **company switcher** in the top bar changes the whole CRM to one company (its products & services, pipeline stages,
leads, deals, campaigns, automations, subscriptions) or to **All companies** for a group view. Customer accounts and
contacts are shared across the group, so one customer can buy from several companies. Companies, their domains, brand
colours, pipeline stages and use cases are edited under **Admin → Companies**; users can be limited to some companies
under **Team & roles**.

Built on the **MERN** stack: MongoDB, Express, React (Vite + Tailwind) and Node.js.

## What's inside

| Area | Highlights |
|---|---|
| **Multiple companies** | Switcher in the top bar, per-company products/services, pipeline stages, use cases, campaigns and automations; group dashboard across companies; per-user company access. |
| **Follow-up radar** | One page (with a count in the menu) so no customer is missed: returning customers waiting, leads without owner or next step, not contacted in 24 h, no contact for 14 days, stuck or overdue deals, customers quiet for 60 days, renewals, cross-sell. |
| **Returning customers** | Enquiries from earlier customers are recognised (email, phone, company), scored up and booked for a call within 2 hours. Accounts get a tier (new, repeat, group customer, key account, plus dormant) and a panel showing what they bought from each company. |
| **Business profiles** | Each company's segments, customer personas, journey and marketing/sales/product to-dos, in the app (Customer profiles, and a persona playbook on each lead and deal) and in [docs/business-profiles](docs/business-profiles/README.md). Leads and deals carry a persona. |
| **Call scripts** | Scripts per company and product variant (and persona), read from a *Call script* button on every lead and deal. Every change is a version: minor (1.0 → 1.1) for wording, major (1.x → 2.0) for a new approach. One version is live at a time; sales can draft, managers make live. |
| **Import contacts and leads** | *Import* on the Contacts and Leads pages reads a CSV saved from Excel or Google Sheets ([template](client/public/templates/contacts-import-template.csv)). *Check file* shows what will happen to each row before anything is saved; existing people are matched by email or phone. |
| **Sample customers** | Companies page → *Load sample customers*: 10 made-up customers at different steps, tagged `sample`, removable in one click. |
| **Role-based logins** | Director, Admin, BDM, Sales, Marketing, Customer Success. Sales see only their own records, BDMs see their team's, leadership sees everything. Permission matrix in one file. |
| **Leads** | Sources (website, WhatsApp, LinkedIn, expo, energy auditor, referral…), score, connected load, use cases, opt-in consent, one-click convert to account + contact + deal. |
| **Pipeline** | Drag-and-drop board: Discovery → Site survey → Pilot/PoC → Proposal → Negotiation → Won/Lost. Lost needs a reason. |
| **Quotes on deals** | Line items from the product catalogue. Each deal shows one-time value (hardware + services), **MRR**, and first-year value. |
| **Subscriptions** | Created automatically when a deal is won. MRR/ARR, devices billed, renewals due, past-due. |
| **Accounts & sites** | Sites carry connected load, contract demand, meters, transformers and DG sets, which is the sizing data for an IoT proposal. |
| **Tasks & timeline** | Calls, site visits, demos, notes, plus every email/WhatsApp on one timeline per record. |
| **Campaigns** | Email, WhatsApp, LinkedIn/Facebook posts, expos, webinars: audience, budget, funnel, cost per lead. |
| **Automations** | Trigger → wait → email / WhatsApp / task sequences (new website lead, qualified lead, proposal nudge, won onboarding, renewal reminder). Respect opt-in, stop on reply. |
| **Integrations** | Pluggable adapters: SMTP email, WhatsApp Business Cloud API, LinkedIn page, Facebook page, SMS stub, inbound webhook. Simulated until credentials are added. |
| **Dashboard** | Pipeline by stage, won this month, MRR/ARR, win rate, lead sources, industry mix, renewals, leaderboard, campaign ROI. |

Developers: start with [docs/DEVELOPER_HANDOVER.md](docs/DEVELOPER_HANDOVER.md).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model, access control, automation engine and how to add
a new integration.

## Putting it online

Vercel + MongoDB Atlas or Render: see [docs/DEPLOY.md](docs/DEPLOY.md).

## Quick start (Docker)

```bash
cp .env.example .env          # optional: set JWT_SECRET, SMTP, WhatsApp keys
docker compose up --build
```

Open http://localhost:5000. On first start an empty database is filled with demo data (`SEED_ON_START=true`).

## Quick start (local development)

Requirements: Node 20+ and MongoDB 7 (local, Docker `docker run -d -p 27017:27017 mongo:7`, or Atlas).

```bash
npm install                 # installs server + client (npm workspaces)
cp .env.example .env
npm run seed                # demo data; add -- --force to wipe and reseed
npm run dev                 # API on :5000, web on :5173 (proxied /api)
```

Open http://localhost:5173.

### Demo logins

All use the password **`Harmonica@123`**. Change or remove them before real use.

| Role | Email |
|---|---|
| Director | director@harmonica.local |
| Admin | admin@harmonica.local |
| BDM (Industrial, manages 2 sales execs) | bdm@harmonica.local |
| BDM (Utilities & Institutions) | bdm2@harmonica.local |
| Sales | sales@harmonica.local, sales2@…, sales3@… |
| Marketing | marketing@harmonica.local |
| Customer success | support@harmonica.local |

Demo customers and people are fictional. Product lists come from each company's website; the Harmonica demo prices
are placeholders. The reset script (below) loads the website catalogues with public prices only (OneIQ plans);
everything else shows *On request* until you set a price.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | API (auto-reload) + Vite dev server |
| `npm run seed` | Load demo data if the DB is empty (`npm run seed -- --force` wipes first) |
| `npm test` | API tests against MongoDB (`MONGO_URI_TEST`, default `mongodb://localhost:27017/harmonica_crm_test`) |
| `npm run build` | Build the client into `client/dist` (served by the API in production) |
| `npm start` | Run the API in production mode |

## Starting fresh (remove demo data)

This deletes **every** record and leaves one admin login:

```bash
# Docker
docker compose exec -e ADMIN_EMAIL=you@company.com -e ADMIN_NAME="Your Name" app node server/src/seed/reset.js --yes
# Local
ADMIN_EMAIL=you@company.com npm run reset -w server -- --yes
```

A temporary password is printed if `ADMIN_PASSWORD` is not set. Also set `SEED_ON_START=false` and
`VITE_SHOW_DEMO_LOGINS=false` in `.env` (then `docker compose up --build -d`) so demo data is not reloaded and the
demo buttons disappear from the sign-in page.

## Configuration

All settings are environment variables; see [`.env.example`](.env.example).

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | **Required in production.** Long random string |
| `CLIENT_ORIGIN` | Allowed browser origin(s) for CORS, comma-separated |
| `AUTOMATION_TICK_MS` | How often the follow-up worker sends due messages |
| `SEED_ON_START` | `true` loads demo data into an empty DB at start |
| `SMTP_*` | Email sending |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp Business Cloud API |
| `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_ORG_URN` | Company-page posts |
| `META_PAGE_ID`, `META_PAGE_TOKEN` | Facebook page posts |
| `INBOUND_WEBHOOK_TOKEN` | Shared secret for `/api/integrations/webhooks/:channel` |
| `VITE_SHOW_DEMO_LOGINS` | Set to `false` at client build time to hide demo buttons on the login page |

## Project structure

```
server/
  src/
    config/        env, db, roles.js (RBAC matrix), pipeline.js (stages, sources, industries)
    models/        Mongoose schemas
    middleware/    auth (JWT, authorize, scopeFilter), error handling
    routes/        REST API; crud.js is the generic scoped CRUD factory
    automation/    engine.js (events → queued steps), worker.js (sender, renewals)
    integrations/  adapter base + email, WhatsApp, SMS, LinkedIn, Facebook
    seed/          demo data
  test/            node:test API tests
client/
  src/
    pages/         one file per screen
    components/    layout, forms, tables, timeline, UI kit
    lib/           form schemas, formatting (₹ lakhs/crores), colours
docs/ARCHITECTURE.md
```

## API at a glance

All routes are under `/api` and need `Authorization: Bearer <token>` except login, health and inbound webhooks.

```
POST /auth/login                GET /auth/me              POST /auth/change-password
GET|POST /leads                 GET|PATCH|DELETE /leads/:id               POST /leads/:id/convert
GET|POST /accounts|contacts|products|activities|subscriptions   (+ /:id)
GET|POST /deals                 GET /deals/board          PATCH /deals/:id/stage
GET|POST /campaigns             GET /campaigns/:id/audience               POST /campaigns/:id/launch
GET|POST /automations           POST /automations/:id/run
GET|POST /messages              POST /messages/:id/cancel
GET /integrations               POST /integrations/test   POST /integrations/webhooks/:channel
GET /dashboard                  GET /search?q=            GET /timeline/:kind/:id     GET /meta
GET|POST|PATCH /users
```

## Going live checklist

- [ ] Set a strong `JWT_SECRET`, change or delete the demo users, set `VITE_SHOW_DEMO_LOGINS=false`.
- [ ] Replace placeholder product prices.
- [ ] Add SMTP credentials; send a test from *Integrations*.
- [ ] WhatsApp: verify the business number in Meta, create approved templates for business-initiated messages,
      set `WHATSAPP_*` and point the webhook at `/api/integrations/webhooks/whatsapp`.
- [ ] Put the API behind HTTPS (Nginx / Caddy / a PaaS) and use MongoDB Atlas or a backed-up replica set.

---
© Kabani Tech Pvt Ltd · Harmonica Energy
