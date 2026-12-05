# Putting the CRM online

Two ways are ready in this repository:

- **Vercel + MongoDB Atlas** (`vercel.json`, `api/index.mjs`): the web app is served as static files and the API runs as
  a Vercel function. The always-on worker is replaced by a scheduled call to `/api/cron/tick`.
- **Render + MongoDB Atlas**: runs the existing Docker container unchanged. (The Render blueprint is in section B, not
  in a `render.yaml` file, because Vercel detects that file and offers a "Services" project that leaves out the API.)

Both need a MongoDB database online. MongoDB Atlas has a free tier.

---

## A. Vercel

### 1. Database: MongoDB Atlas (about 10 minutes)
1. Sign up at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster. Pick the Mumbai region (AWS ap-south-1).
2. **Database Access**: add a database user with a strong password.
3. **Network Access**: add `0.0.0.0/0`. Vercel's addresses change, so the database is protected by the user and password.
4. **Connect > Drivers**: copy the connection string, put in the password, and add the database name before the `?`:
   `mongodb+srv://crm:<password>@cluster0.xxxxx.mongodb.net/harmonica_crm?retryWrites=true&w=majority`

   (Alternative: in Vercel, Project > Storage > MongoDB Atlas creates the database and sets `MONGODB_URI` for you. The CRM
   reads either `MONGO_URI` or `MONGODB_URI`.)

### 2. App: Vercel (about 10 minutes)
1. Sign in at https://vercel.com with GitHub. Allow Vercel to see the private `harmonica-crm` repository.
2. **Add New > Project**, import `harmonica-crm`. Framework preset: **Other**. Leave the build settings as they are: they
   come from `vercel.json` (install `npm ci`, build `npm run build`, output `dist`, a copy of `client/dist`).
3. Add these **Environment Variables** before the first deploy:

   | Name | Value |
   |---|---|
   | `MONGO_URI` | the Atlas connection string from step 1 |
   | `JWT_SECRET` | a long random text (40+ characters); it signs the logins |
   | `CRON_SECRET` | another long random text; it protects the scheduled jobs |
   | `SEED_ON_START` | `true` for the first deploy (loads the demo data into an empty database) |
   | `CLIENT_ORIGIN` | the site address, e.g. `https://harmonica-crm.vercel.app` |

4. **Deploy**. Open the address Vercel shows. The very first page load takes 10 to 20 seconds while the database is set
   up; after that it is quick. Sign in with a demo login (see README) to check it works.

### 3. Follow-ups on time (scheduled jobs)
The CRM sends due follow-up emails and WhatsApp messages, checks renewals and refreshes customer tiers from
`GET /api/cron/tick`. `vercel.json` runs it once a day, which is all the free (Hobby) plan allows.

To run it every 5 minutes:
- **On Vercel Pro**: change the schedule in `vercel.json` to `"*/5 * * * *"`.
- **On the free plan**: create a free job at https://cron-job.org (or any scheduler) that calls
  `https://<your-site>/api/cron/tick?tiers=false` every 5 minutes with the header
  `Authorization: Bearer <CRON_SECRET>`. Keep Vercel's daily run for the tier refresh.

### 4. Before the team uses it for real
1. Change `SEED_ON_START` to `false` and redeploy, so demo data is never loaded again.
2. Add each person under **Team & roles** with their own email and password; remove or change the demo users.
3. Add `VITE_SHOW_DEMO_LOGINS` = `false` and redeploy, to hide the demo-login buttons on the sign-in page.
4. Vercel's free Hobby plan is meant for personal, non-commercial use. For company use Vercel asks for the Pro plan.

Every push to `main` redeploys the site. Pull requests get their own preview address.

---

## B. Render (Docker, no changes)
1. Create the Atlas database as in A.1.
2. Sign up at https://render.com with GitHub. Either create a **New > Web Service** from the repository with runtime
   Docker and health check `/api/health`, or save the blueprint below as `render.yaml` in the repository root and use
   **New > Blueprint** (remove the file again before using Vercel):

```yaml
# Render Blueprint: one web service running the Docker image (API + built client).
# The database is MongoDB Atlas: paste its connection string as MONGO_URI when Render asks.
services:
  - type: web
    name: kabani-group-crm
    runtime: docker
    plan: free
    region: singapore
    healthCheckPath: /api/health
    envVars:
      - key: MONGO_URI
        sync: false
      - key: JWT_SECRET
        generateValue: true
      - key: SEED_ON_START
        value: "true"
      - key: CLIENT_ORIGIN
        sync: false
```

3. Paste the Atlas string as `MONGO_URI` and the site address as `CLIENT_ORIGIN`. `JWT_SECRET` is generated.
4. Free Render services sleep after about 15 minutes without visits (the next visit takes up to a minute, and
   follow-ups pause while asleep). A paid instance stays awake.
