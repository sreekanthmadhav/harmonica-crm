# Eventribe: business and customer profile

Website: https://eventribe.in · Tagline: "One link for your event, a QR ticket for every guest"

> Facts come from the company website (read 4 Dec 2026). The marketing, sales and product lists are recommendations. Generated from `server/src/seed/profiles.js`; edit that file and re-run `node server/src/seed/profilesToMarkdown.js`.

## Summary

Eventribe (operated by Kabani Tech Pvt Ltd) gives event hosts one link for their event and a QR ticket for every guest: event page, ticket types, booking without an account or app, Razorpay payments, guest list and phone check-in. The website positions it as "a tool for hosts, not a marketplace": events are shared by link, not listed in a directory.

**How it makes money.** Free plan: no plan fee, 20% commission per paid ticket, no fees on free events, limits of 3 live events and 500 tickets a month. Paid plans (Pro, Business) lower the commission and add SMS, WhatsApp and discount codes. 18% GST on fees.

**How customers buy.** Hosts sign up at app.eventribe.in and create an event themselves. Guests book from the event link.

**Two-sided business.** Hosts are the paying customers and the CRM leads. Guests (attendees) are the host's audience; keep them out of the sales CRM unless they become hosts.

**Decision needed.** The website says Eventribe is not a discovery marketplace. If event discovery is planned, it changes the guest persona into a customer and needs its own marketing plan. Decide before building discovery features.

**Ideal customer.** A host who runs events again and again and today collects bookings over WhatsApp and UPI screenshots.

## Why customers buy

- An event page in minutes, shared anywhere by link
- Guests book with name and a one-time code: no account, no app
- Every guest gets their own QR ticket; check-in with any phone
- No fees on free events, no setup fee

## How we sell

Product-led with a light touch: sign-up, onboarding call, first event live, second event. Hosts are accounts in the CRM; guests stay in the product.

**Sales cycle.** Days. The milestone that matters is the second event (assumption).

## Qualification questions (first call)

1. What events do you run, and how often?
2. How many guests per event, and free or paid?
3. How do you take bookings and payments today?
4. Do you need ticket types (early bird, members, batches)?
5. Who checks guests in at the door?

## Products and services in the CRM

| Code | Name | Type | Price |
|---|---|---|---|
| ET-FREE | Free events | software | not set yet |
| ET-PAID | Paid ticketing | software | not set yet |
| ET-SETUP | Event setup assistance | service | not set yet |

## Sales pipeline stages

New host lead (10%) → Onboarding call (30%) → First event live (60%) → Repeat host (85%) → Won / Lost

## Customer segments

- **Independent workshop hosts.** Artists, makers and instructors running paid workshops (pottery, art, cooking...).
- **Studios and academies.** Yoga, dance, music, art and fitness studios running regular classes.
- **Communities and meetups.** Tech, startup, hobby and alumni communities, often free events.
- **Trainers and educators.** Skill trainers and corporate trainers running sessions.
- **Retreat organisers.** Wellness and travel retreats with higher ticket prices.

## Customer personas

The key in brackets is what the CRM stores on leads and deals (`persona`).

### Independent workshop host (`workshop_host`)

Segment: Independent workshop hosts. Role: Host (decides and pays commission). Audience: buyer (pays us).

- **Goals:** Sell seats without chasing payments on WhatsApp; A professional event page
- **Pains:** Collecting payments by UPI screenshots; No-shows and manual guest lists
- **Buying triggers:** Planning the next workshop; A messy event with payment confusion
- **Where to reach them:** Instagram; WhatsApp groups; Cafés and co-working spaces
- **Objections:** 20% commission on the free plan; When the money arrives
- **Offer:** Set up their first event with them; show the guest booking flow on their phone.
- **First step:** Onboarding call and first event live within a week.

### Studio / academy owner (`studio_owner`)

Segment: Studios and academies. Role: Owner. Audience: buyer (pays us).

- **Goals:** Regular classes booked and paid in advance; Know who attends
- **Pains:** Recurring classes managed by hand; Batch capacity
- **Buying triggers:** New batch or season; Opening a second studio
- **Where to reach them:** Instagram; Local partnerships; Referrals between studios
- **Objections:** Commission on frequent classes
- **Offer:** Paid plan with lower commission once they run several events a month.
- **First step:** Onboarding call.

### Community / meetup organiser (`community_organiser`)

Segment: Communities and meetups. Role: Volunteer or community lead. Audience: buyer (pays us).

- **Goals:** Simple RSVP and check-in for free events; A guest list they can contact
- **Pains:** Forms and spreadsheets; Unknown turnout
- **Buying triggers:** Next meetup date
- **Where to reach them:** LinkedIn; Community platforms; Word of mouth
- **Objections:** Has to be free
- **Offer:** Free events have no fees; move to paid ticketing for paid meetups later.
- **First step:** Share a template event they can copy.

### Trainer / educator (`trainer`)

Segment: Trainers and educators. Role: Trainer or training company. Audience: buyer (pays us).

- **Goals:** Registrations and payments for sessions; Professional confirmation emails
- **Pains:** Invoices and attendance lists by hand
- **Buying triggers:** New course batch
- **Where to reach them:** LinkedIn; OneIQ and Kabani customer base
- **Objections:** Needs invoices and GST details
- **Offer:** Paid ticketing with ticket types for early bird and group.
- **First step:** Onboarding call.

### Retreat organiser (`retreat_organiser`)

Segment: Retreat organisers. Role: Owner. Audience: buyer (pays us).

- **Goals:** Collect higher-value bookings safely; Manage limited capacity
- **Pains:** Large payments over chat; Refund requests
- **Buying triggers:** Announcing a retreat
- **Where to reach them:** Instagram; Travel and wellness communities
- **Objections:** Refunds (shown as coming soon on the website)
- **Offer:** Paid plan with capacity limits and ticket types.
- **First step:** Onboarding call.

### Regular attendee (`repeat_attendee`)

Segment: Attendees. Role: Community member or learner. Audience: user, not a buyer (keep out of the sales pipeline).

- **Goals:** All bookings in one place; Hear about the next event from hosts they like
- **Pains:** Tickets spread across emails; Missing the next event
- **Buying triggers:** A host shares a new link
- **Where to reach them:** Host WhatsApp groups; Instagram
- **Offer:** "My bookings" today; following a host later.
- **First step:** Not a sales lead. Keep in the product, not the CRM.

### Event explorer (only if discovery is built) (`event_explorer`)

Segment: Attendees. Role: Student or young professional looking for things to do. Audience: user, not a buyer (keep out of the sales pipeline).

- **Goals:** Find and book an event in a minute
- **Pains:** Does not know what is on nearby
- **Buying triggers:** Weekend plans; New in the city
- **Where to reach them:** Instagram; Search
- **Offer:** Opt-in city and category listings, chosen per event by the host, so the "never listed" promise still holds for hosts who want privacy.
- **First step:** Product decision first (see the decision needed above).

## Customer journey

New host lead → Onboarding call → First event live → First event done (sales reviewed) → Second event within 60 days → Repeat host → Upgrade to a paid plan

## Returning customers

A host who runs a second event, or any host with two or more events.

- Personal check-in after every event with their sales figures
- Offer a paid plan once fees on the free plan exceed its price
- Faster payout support and priority help on event day
- Feature their events in Eventribe social posts (with permission)

## Cross-sell inside the group

- Trainers and studios → OneIQ for their staff
- Kabani Tech and OneIQ events → run on Eventribe

## Marketing: to do

- Instagram reels showing a host selling out with one link; partner with cafés, studios and co-working spaces in Kerala first.
- Referral credit for hosts who bring another host.
- Publish the Pro and Business plan prices on the pricing page.
- Fix the website issues listed below before paid promotion.

## Sales: to do

- Treat every new host sign-up as a lead: call within 24 hours and help publish the first event.
- Track each host's events and ticket sales; flag hosts with no event in 60 days for a check-in.
- Upgrade conversation when a host runs 3+ events a month or asks for WhatsApp/SMS.

## Product: to do

- Finish the "coming soon" items hosts ask about most: phone scanner, refunds from the dashboard, bank withdrawals.
- Send host sign-ups and events to the CRM automatically (webhook into /api/leads).
- Decide on event discovery (see open decision).

## Numbers to track

- Active hosts
- Events published per month
- Gross ticket sales
- Fee revenue (take rate)
- Hosts running a second event within 60 days
- Free to paid plan upgrades

## Website fixes noticed

- Sample event "Pottery for Beginners" is dated 28 Nov 2026, which has passed.
- Example link uses eventribe.com while the site is eventribe.in.
- Pro and Business plan prices are not shown on the pricing page.
- Pricing page says money can be withdrawn after the event; the features page lists withdrawals as coming soon.
- No social links or app store links.
