# Architecture

```
client/  React 18 + Vite + Tailwind  ──/api──▶  server/  Express + Mongoose  ──▶  MongoDB
                                                   │
                                                   ├─ domain events (services/events.js)
                                                   │     └─ automation engine (automation/engine.js)
                                                   │            └─ queues Message / Activity docs
                                                   └─ worker (automation/worker.js, every AUTOMATION_TICK_MS)
                                                          └─ integrations/index.js ─▶ adapters (email, WhatsApp, SMS, LinkedIn, Facebook…)
```

## Companies (multi-company)

* `companies` holds each business in the group: name, domain, brand colour, logo, pipeline stages, use cases.
* Company-owned records carry a `firm` field (leads keep `company` for the prospect's own company name):
  leads, deals, products, subscriptions, campaigns, automations, activities, messages.
* Accounts and contacts are a shared customer master (no `firm`).
* The client sends `X-Company: <id>` or `all`. `middleware/company.js` checks the user may access it and sets
  `req.companyFilter`, which `routes/crud.js` and the custom routes merge into every query. New records go to the
  selected company; in *All companies* view the form asks which company.
* Directors and admins see every company; other users see the companies listed on their user record (empty = all).
* Deal stages come from the deal's company (`stagesOf(company)` adds Won/Lost). The board needs one company selected;
  the list view and dashboard work across companies.
* Automations only fire for records of their own company.

## Customer profiles, returning customers and the radar

* `Company.profile` (Mixed) holds the business profile (segments, personas, journey, plans) from `seed/profiles.js`.
  `syncCompanies()` adds missing group companies and missing profile sections at start-up without deleting anything.
* `Lead.persona` / `Deal.persona` / `Contact.persona` store a persona `key` from the company's profile.
* `services/customers.js` recognises returning customers when a lead is created (`routes/leads.js` beforeCreate /
  afterCreate: flag, owner, score, 2-hour call task), and keeps account tier, lifetime value, companies bought from
  and the dormant flag up to date on deal won/lost and every 6 hours. `relationship()` powers
  `GET /api/accounts/:id/relationship`.
* `GET /api/attention` (`routes/attention.js`) returns the follow-up radar for the selected company or the whole group,
  scoped to the user's own/team records.

## Data model

| Collection | What it holds | Notes |
|---|---|---|
| `users` | Logins, role, manager, targets | `manager` drives BDM team visibility |
| `leads` | Raw enquiries | `consent.email/whatsapp` gates automated messages; `convert` creates account + contact + deal |
| `accounts` | Companies / campuses / utilities | `sites[]` holds connected load, contract demand, meters, DTs, DG sets |
| `contacts` | People at accounts | `decisionRole` (economic buyer, technical buyer, champion…) |
| `products` | Devices, cloud plans, services | `billingCycle` one_time / monthly / quarterly / yearly |
| `deals` | Opportunities | Line items → `oneTimeValue`, `mrr`, `firstYearValue`; stage history |
| `subscriptions` | Recurring revenue after a win | Auto-created from recurring line items when a deal is won; renewal reminders |
| `activities` | Calls, visits, demos, tasks, notes | Linked to lead / account / contact / deal |
| `campaigns` | Marketing campaigns | Audience filter over leads; launch queues messages or publishes a post |
| `automations` | Trigger → steps sequences | Steps: send message (channel, delay) or create task |
| `messages` | Every outbound / inbound message | `status` queued → sending → sent / failed / skipped / cancelled |

## Access control

`server/src/config/roles.js` is the single source of truth:

* **permissions**: per role, per resource, which actions (`read`, `create`, `update`, `delete`, `convert`, `export`, `manage`).
* **scope**: `all` (director, admin, marketing, customer success), `team` (BDM: own + direct reports), `own` (sales).

`authorize(resource, action)` guards each route, and `scopeFilter(user)` is merged into every query on owned records,
so a sales executive cannot read or edit someone else's lead even by guessing its id. Sales users cannot re-assign owners.

**Extra permissions per person.** A small team often has one person doing several jobs, for example Marketing who also
starts deals. `GRANTS` in the same file lists switches an admin or director can tick for one person in
Team & roles → edit person: start deals, work on deals, add leads, campaigns, automations, products and prices,
subscriptions, publishing scripts, export, reports, and seeing the team's or everyone's records. They are stored in
`User.grants`. Each grant only adds; it never removes what the role allows. `can(user, …)`, `scopeOf(user)` and
`permissionsFor(user)` combine the role with the grants, and `/auth/me` sends the combined set, so the UI follows
without changes. Every change is kept in `User.grantLog` (who, when, what was added or removed), and the person gets
a note in the bell. As the team grows, untick the grants instead of changing roles.
The client reads the same matrix from `/api/meta` to hide menus and buttons; the server is what enforces it.

## Automations

1. A route emits a domain event (`lead.created`, `lead.status_changed`, `deal.stage_changed`, `deal.won`, `deal.lost`,
   `subscription.renewal_due`).
2. `automation/engine.js` finds active automations for that event whose `conditions` match the record
   (simple equality, e.g. `{ source: 'website' }`).
3. Each step becomes a `Message` (with `scheduledAt = now + delay`) or an owner `Activity`.
   The recipient comes from the lead, or the deal's contact, or the account's first contact. If there is no address or
   no consent for that channel, the message is stored as `skipped` with the reason.
4. `automation/worker.js` claims due messages atomically and hands them to the channel adapter.
5. An inbound reply hitting `/api/integrations/webhooks/:channel` cancels that person's pending messages from
   automations with `stopOnReply`.

The in-process event bus is fine for a single API instance. To scale out, replace `services/events.js` with a queue
(BullMQ on Redis, SQS…) and run the worker as its own process; the worker is already safe to run concurrently.

## Adding an integration

1. Create `server/src/integrations/adapters/<name>.js` extending `ChannelAdapter` (`isConfigured`, `requiredEnv`,
   `send` and/or `publish`).
2. Register it in `server/src/integrations/index.js` (one adapter per channel; registering another for the same channel
   swaps provider, e.g. WhatsApp via Gupshup / Interakt / Twilio instead of Meta Cloud API).
3. Add its env vars to `.env.example`. The Integrations page lists it automatically.

Until credentials are present every adapter runs in **simulated** mode: messages are marked sent with `simulated: true`,
so the whole flow can be demoed safely.

## Ideas for next iterations

* Quotation PDF from a deal's line items (with GST), and e-signature.
* WhatsApp template messages (needed outside the 24-hour window) and delivery/read receipts via webhook.
* Website form → `POST /api/leads` with an API key, and LinkedIn Lead Gen Forms / Meta lead ads sync.
* Device install base per site, linked to the Harmonica cloud so customer health uses live telemetry.
* Lead scoring from engagement (opens, replies, site load), and forecasting by close month.
* Audit log of record changes; soft delete.
