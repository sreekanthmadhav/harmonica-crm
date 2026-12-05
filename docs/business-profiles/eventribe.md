# Eventribe: business and customer profile

Website: https://eventribe.in · Tagline: "One link for your event, a QR ticket for every guest"

> Built from the CEO's brief (5 Dec 2026) and the company website. The marketing, sales and product lists are recommendations; "(assumption)" marks figures to confirm. Generated from `server/src/seed/profiles.js`; edit that file (and seed/setup.js, seed/profiles-group.js) and re-run `node server/src/seed/profilesToMarkdown.js`.

## Summary

Eventribe is an event management and event discovery platform for organisers who do not have a team to manage registrations and payments. An organiser makes an event page and gets a link; people join through the link, pay and get a ticket; before the event the organiser sees how many have registered, and on the day tickets are verified at the door.

**How it makes money.** Organisers pay: a commission on paid tickets (free plan: 20%, no fee on free events) or a paid plan with lower commission and extras (SMS, WhatsApp, discount codes). Attendees use it free. Discovery brings organisers more attendees, which is what keeps them coming back.

**How customers buy.** Organisers sign up and create an event themselves, or are helped by the team; attendees find events through the link the organiser shares or, with discovery, on Eventribe.

**Two-sided business.** Two sides. Organisers are the paying customers and the CRM leads and accounts; each event is a deal. Attendees are the audience: they are marketed to for discovery, and an attendee who starts organising becomes a lead.

**Ideal customer.** An organiser who runs events again and again without a team, and today handles registrations and payments by WhatsApp, UPI screenshots or Google Forms.

## Why customers buy

- Event page and link in minutes
- Registrations and payments handled; every attendee gets a ticket
- Live count of registrations before the event
- Ticket check at the door with a phone
- Discovery: new attendees find the event on Eventribe

## How we sell

Product-led with a human touch. Organisers sign up themselves; the team calls new organisers, helps the first event go live and checks in after every event. Each event moves through the pipeline: drafted, published, registrations open, event day, done and paid out.

**Sales cycle.** Days per event. The milestone that matters is the organiser's second event (assumption).

## Qualification questions (first call)

1. What events do they run, and how often?
2. How many attendees per event, free or paid, at what price?
3. Who handles registrations and payments today, and how?
4. Do they want the event listed for discovery?
5. When is the next event?

## Products and services in the CRM

| Code | Name | Type | Price |
|---|---|---|---|
| ET-FREE | Free events | software | not set yet |
| ET-PAID | Paid ticketing | software | not set yet |
| ET-SETUP | Event setup assistance | service | not set yet |

## How it is set up in the CRM

What things are called: a lead is a **Organiser lead**, a deal is a **Event**, an account is a **Organiser**.

**Sales pipeline:** New organiser (10%) → Contacted (20%) → Event page drafted (40%) → Event published (60%) → Registrations open (75%) → Event day: check-in (90%) → Won / Lost

**After the sale (tracked on each won event):** Payout settled → Attendee report & feedback shared → Next event planned

**Lead sources:** Signed up on Eventribe, Attendee turned organiser, Instagram, WhatsApp, Referral, College / research lab, Community group, Venue partner, LinkedIn, Website, Existing group customer, Other

**Industries / domains:** Workshops & classes, Tech & startup meetups, College fests & clubs, Fitness & wellness, Music & arts, Corporate & training, Conferences, Community & social, Retreats & travel, Other

**Interested in:** Event page, Registrations, Online payments, QR tickets, Check-in at the door, Attendee list & count, Free event, Paid tickets, Listed for discovery

**Questions on every lead** (stored in `details`):

- Organiser: Individual / Community / club / College / student body / Business / studio / Company / corporate / NGO
- Team running events: Just me / 2–5 people / More than 5
- Events a year
- Next event date
- Attendees per event
- Tickets: Paid / Free / Both
- Typical ticket price (₹)
- Registrations today: WhatsApp & UPI / Google Forms / Another ticketing platform / Nothing yet
- Discovery

**Fields on every event:**

- Event date
- City / venue
- Capacity
- Ticket price (₹)
- Tickets sold
- Checked in on the day
- Discovery

## Customer segments

- **Independent organisers.** Trainers, artists, makers, coaches running workshops and classes by themselves.
- **Communities and clubs.** Tech meetups, hobby groups, running clubs, alumni groups.
- **Colleges and student bodies.** Fests, technical events, workshops and club events.
- **Businesses and studios.** Studios, cafés, venues and small businesses running regular events and retreats.
- **Companies and trainers.** Corporate trainings, conferences and launch events.
- **Attendees (discovery).** People looking for events to go to: not buyers, but what makes the platform valuable to organisers.

## Customer personas

The key in brackets is what the CRM stores on leads and deals (`persona`).

### Independent organiser (`independent_organiser`)

Segment: Independent organisers. Role: Runs events alone (decides and pays commission). Audience: buyer (pays us).

- **Goals:** Fill seats without chasing payments; Look professional
- **Pains:** UPI screenshots and WhatsApp lists; No-shows; No idea how many will come
- **Buying triggers:** Planning the next workshop; A messy event
- **Where to reach them:** Instagram; WhatsApp groups; Cafés, studios and co-working spaces
- **Objections:** Commission on paid tickets; When the money arrives
- **Offer:** Set up their first event page with them on a call; show the attendee booking on their phone.
- **First step:** Onboarding call within 24 hours of sign-up.

### Community or club organiser (`community_organiser`)

Segment: Communities and clubs. Role: Volunteer lead. Audience: buyer (pays us).

- **Goals:** Simple registrations and check-in; A list of who came
- **Pains:** Forms and spreadsheets; Unknown turnout
- **Buying triggers:** Next meetup date
- **Where to reach them:** LinkedIn; Community platforms; Word of mouth
- **Objections:** It has to be free
- **Offer:** Free events have no fees; discovery listing to grow the community.
- **First step:** Share a template event they can copy.

### College event coordinator (`college_organiser`)

Segment: Colleges and student bodies. Role: Student coordinator or faculty in charge. Audience: buyer (pays us).

- **Goals:** Registrations and payments for fests and workshops; Entry management on the day
- **Pains:** Hundreds of registrations by form; Cash and UPI reconciliation; Gate crowding
- **Buying triggers:** Fest season; Technical event announced
- **Where to reach them:** College ambassadors; Instagram; Kabani Tech college network
- **Objections:** Approval from the college; Commission on student tickets
- **Offer:** Event page with ticket types (early bird, team) and phone check-in for volunteers.
- **First step:** Call with the coordinator and the faculty in charge.

### Studio or business running regular events (`business_organiser`)

Segment: Businesses and studios. Role: Owner. Audience: buyer (pays us).

- **Goals:** Regular classes and retreats booked in advance; Repeat attendees
- **Pains:** Recurring events managed by hand; Capacity limits
- **Buying triggers:** New batch or season; Retreat announced
- **Where to reach them:** Instagram; Local partnerships; Venue partners
- **Objections:** Commission on frequent events
- **Offer:** Paid plan with lower commission once they run several events a month.
- **First step:** Onboarding call and a recurring-event set-up.

### Company or trainer (`corporate_organiser`)

Segment: Companies and trainers. Role: HR, marketing or a training company. Audience: buyer (pays us).

- **Goals:** Professional registration and confirmation; Attendance list for reports
- **Pains:** Invoices, GST details and attendance by hand
- **Buying triggers:** Training calendar; Product launch or conference
- **Where to reach them:** LinkedIn; OneIQ and Kabani Tech customers
- **Objections:** Needs invoices and GST details
- **Offer:** Ticket types, attendee export and invoices.
- **First step:** Call to plan the first event.

### Event explorer (`event_explorer`)

Segment: Attendees (discovery). Role: Student or young professional looking for things to do. Audience: user, not a buyer (keep out of the sales pipeline).

- **Goals:** Find something good to do this weekend; Book in a minute
- **Pains:** Does not know what is on nearby
- **Buying triggers:** Weekend plans; New in the city
- **Where to reach them:** Instagram; Search; Friends
- **Offer:** Discovery by city and category; book without an account.
- **First step:** Marketing audience, not a sales lead.

### Regular attendee (`regular_attendee`)

Segment: Attendees (discovery). Role: Community member or learner. Audience: user, not a buyer (keep out of the sales pipeline).

- **Goals:** All tickets in one place; Hear about the next event from organisers they like
- **Pains:** Tickets spread across emails; Missing the next event
- **Buying triggers:** An organiser announces a new event
- **Where to reach them:** Organiser WhatsApp groups; Instagram
- **Offer:** My bookings; follow an organiser. Regulars who start organising become leads.
- **First step:** Marketing audience, not a sales lead.

## Customer journey

New organiser → Contacted → Event page drafted → Event published → Registrations open → Event day: check-in → Won: event done → Payout settled → Attendee report & feedback → Next event planned → Repeat organiser → Paid plan

## Returning customers

An organiser who runs a second event, or any organiser with two or more events.

- Check-in after every event with their numbers (registrations, attendance, sales)
- One-click "repeat this event"
- Priority listing in discovery for repeat organisers
- Paid plan offered once commission on the free plan exceeds its price

## Cross-sell inside the group

- Trainers, studios and companies with staff: OneIQ
- Organisers with a product idea (makers, hackathon teams): Kabani Tech
- Kabani Tech, Harmonica and OneIQ events and trainings: run on Eventribe

## Marketing: to do

- Organiser side: "Your event, one link, no team needed" campaigns on Instagram and in WhatsApp communities
- Attendee side (discovery): city and category pages, weekly "what's on" posts, and sharing from every ticket
- College ambassador programme for fest season
- Referral credit for organisers who bring another organiser
- Align the website with discovery: it still says "not a marketplace, never listed in a directory"

## Sales: to do

- Call every new organiser within 24 hours and help publish the first event
- Track each event as a deal, from draft to payout
- Check in after every event; flag organisers with no event in 60 days
- Upgrade talk when an organiser runs 3 or more events a month

## Product: to do

- Discovery: city and category browsing, organiser opt-in per event, follow an organiser
- Finish the "coming soon" items: phone scanner, refunds, withdrawals
- Send organiser sign-ups and events to the CRM automatically
- Organiser dashboard: registrations count, check-ins, payout status

## Numbers to track

- Active organisers
- Events published a month
- Tickets sold and gross ticket value
- Organisers running a second event within 60 days
- Attendees from discovery
- Free to paid plan upgrades

## Website fixes noticed

- The site says Eventribe is "a tool for hosts, not a marketplace" and events are "never listed in a directory"; update it for discovery.
- Sample event "Pottery for Beginners" is dated 28 Nov 2026, which has passed.
- Example link uses eventribe.com while the site is eventribe.in.
- Pro and Business plan prices are not shown on the pricing page.
- Pricing page says money can be withdrawn after the event; the features page lists withdrawals as coming soon.
