# The sales flow: from enquiry to won deal

This is the one page a salesperson, a manager and a developer can all work from. It describes the simplified flow
built on the `claude/crm-simplify-*` branch (December 2026). The full cross-check with the CEO's decisions to make is
in the shared doc linked from the pull request.

## Four words, fixed meanings

| Word | What it is | Example |
|---|---|---|
| **Lead** | An enquiry that has not been worked yet. It belongs to one company in the group. | "Ravi from Flowline Pumps filled the website form asking about vibration sensors." |
| **Account** | The customer company (or site). Shared across the group. | Flowline Pumps Pvt Ltd |
| **Contact** | A person at the account. Shared across the group. | Ravi Menon, Maintenance Head |
| **Deal** | One sales opportunity on the Pipeline, with a quote. | "Flowline: vibration monitoring on 12 pumps" |

Saving a lead **finds or creates its account and contact straight away** (`services/salesFlow.js`
`ensureAccountAndContact`): the contact by email or phone, the account by the contact's account, a returning-customer
match, or the same company name. A lead with no company name is a person only (contact, no account). So every
enquiry appears under Accounts and Contacts as soon as it is saved, as a *prospect*.

## The path

```
Lead:   New ──► Contacted ──► Qualified ──► [Start deal]          (or Not a fit at any point)
                                                │
Deal:   Discovery ─► Site survey ─► Pilot / PoC ─► Proposal sent ─► Negotiation ─► Won
                          └──────────── skip ──────────►┘                         └► Lost (with a reason; can be reopened)
```

- **Lead statuses are four:** New, Contacted, Qualified, Not a fit (`unqualified`). "Nurturing" is gone: old nurturing
  leads become Contacted and keep a `nurturing` tag. *Deal started* (`converted`) is set by the system.
- **Start deal** (`POST /api/leads/:id/convert`) puts the lead on the pipeline at the first stage, with its account,
  contact, use cases and estimates, and a next step for tomorrow. It is one click on the lead page and on the
  **New leads** lane of the Pipeline board.
- **Any stage can be chosen.** Site survey straight to Proposal sent is normal; so is Proposal sent to Won. A lost deal
  can be reopened. Every move is recorded in the stage history and the timeline.

## What "done" means at each stage

Each stage has a short checklist (`server/src/config/checklists.js`, stored on `Company.pipeline[].checklist`; ticks
on `Deal.checks[stage][item]`). For Harmonica:

| Stage | Checklist |
|---|---|
| Discovery | Problem and use case confirmed · Decision maker and technical contact identified · Rough quantity estimated · Site survey date fixed |
| Site survey | Site visited, panels and photos captured · SLD or load list collected · Metering points and quantities counted · Survey summary shared |
| Pilot / PoC | Scope and success criteria agreed · Devices installed · Dashboard live for the customer · Pilot review meeting done |
| Proposal sent | Quote built in the CRM · **Proposal emailed with the PDF attached** (ticks itself) · Customer confirmed receipt |
| Negotiation | Price, payment and delivery terms agreed · PO, LOI or signed order received |

**Colours** (same on the deal page and the pipeline cards, `client/src/lib/dealHealth.js`):

| Colour | Meaning |
|---|---|
| Green | Stage passed with its checklist complete |
| Amber | Stage passed with items missing |
| Blue | Current stage, next step dated and not overdue |
| Red | Current stage with no next step, or the next step is overdue |
| Grey | Not reached yet, or skipped |

The checklist does not block a move (open decision for the CEO: whether required items should block, and who can
override).

## One form after every call: Log call

On the lead and the deal page, **Log call** (`POST /api/calls`) records in one save:

1. the type (call, meeting, site visit, demo, WhatsApp chat) and outcome (spoke to them, no answer, busy, call back,
   wrong number);
2. what the customer said (feedback), kept in the history for whoever picks the record up next;
3. for a lead: the status (speaking to a New lead makes it Contacted automatically);
   for a deal: the checklist items done on this call and the stage after it;
4. the **next step and its date**, required while the lead or deal is open.

## Tasks fill themselves: My day

Every open lead and deal keeps **exactly one open next-step task** (`Activity.role = 'next_step'`), kept in step with
`Lead.nextFollowUpAt` / `Deal.nextStepAt` by `syncNextStepTask`. Log call, Start deal and editing the date all update
it; Not a fit, Won and Lost close it. **My day** (`/activities`) has five tabs that never overlap: Overdue, Today,
Upcoming, Done, and **Needs attention** (the old Follow-up radar, now including deals with no or overdue next step).

## Handing a call up the team, and making sure it happens

A customer often needs more than one person: the cold caller speaks first, then a BDM, an application engineer,
the CTO or, for a big customer, the CEO. In **Log call**, under the next step, **Who makes this call** picks that
person (the list shows the caller's own managers first, then the technical team, then everyone else), with a short
brief for them.

- The next-step task is then owned by that person (`Activity.handoff`, `requestedBy`), and they are added to the
  lead's or deal's `team`, so they can open it and log the call even if it is not theirs (`recordScope` in
  `middleware/auth.js`).
- They get an alert in the **bell** (top right) and an email, and the call sits in their **My day** on that date.
  **Week plan** groups the coming days under date headings; **Asked of others** shows the calls you handed over that
  are still waiting.
- When anyone logs a call on that record, the handed-over step closes and the person who asked is told what happened.
  The next step then goes back to the owner unless another person is picked.
- If it is not made (`services/handoffs.js`, hours in `config/handoffs.js`): after **2 hours** the caller and the
  person who asked are alerted; after **24 hours** their managers (`User.manager`, the "Reports to" field) are told
  the customer may be lost. Needs attention shows **Handed-over calls not made** at the top. Every next step set from
  now on is watched the same way, so a sales executive's missed call also reaches their manager after a day.
- **Team check** (managers, `/team-check`) lists everyone below you in the reporting line: calls waiting, late,
  handed to them, asked of others, calls in the last 7 days, and **when they last used the CRM** (`User.lastSeenAt`).
  People with calls waiting who have not opened the CRM in 3 days are flagged, also in Needs attention.
- A new role, **Technical team** (`technical`), is for application engineers and the CTO. Set **Reports to** for every
  person in Team & roles, or the manager alerts have no one to reach.
- The alerts run from the always-on worker, from `/api/cron/tick`, and at most every 10 minutes from normal use of
  the CRM (Vercel's free plan runs cron only once a day).

## Conversation: every email and WhatsApp in one thread

The **Email / WhatsApp** tab on a lead or deal (`GET /api/messages/conversation`) shows every message with the
person, in and out, including automated follow-ups, oldest first.

- **Send email with attachments** from the CRM (up to 3 MB a file, stored in `Attachment`, sent through SMTP).
  An email with an attachment sent while a deal is at Proposal sent ticks "Proposal emailed".
- **WhatsApp:** send through the WhatsApp Cloud API when it is connected, or *Open in WhatsApp* on the phone with the
  text ready; either way it is logged.
- **Replies:** arrive automatically through the inbound webhook (`POST /api/integrations/webhooks/:channel?token=`),
  which understands the WhatsApp Cloud API payload and SendGrid, Mailgun and Postmark inbound email, and matches the
  sender by email or phone (however the number was typed). Until a mailbox is connected, **Log a reply** pastes a
  reply in by hand. A reply stops pending automated follow-ups for that person.

## Call scripts

**Opening** is shown as a large blue block ("say this first") and **Find out** as numbered questions in an amber
block, then Tell them, Next step and objections. Any section headed Opening or Find out is highlighted.

## Campaigns

Campaign cards show **leads, deals started, deals won, value won and cost per won deal**
(`GET /api/campaigns/results`), worked out from the leads that carry the campaign.

## Next phases (not built yet)

- Connect a Gmail or Microsoft 365 mailbox so replies flow in without a forwarding service.
- Quantities block on the deal (meters, vibration and temperature sensors, gateways, sites) feeding the quote.
- Calling from the CRM (Exotel, Knowlarity or Twilio click-to-call) with recording and the Log call form opening
  when the call ends. Customers must be told when calls are recorded.
- Optional checklist gating with manager override; a fixed list of lost reasons.
