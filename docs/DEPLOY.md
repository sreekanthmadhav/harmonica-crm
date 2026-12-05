# Putting the CRM online (Render + MongoDB Atlas)

The CRM runs as one Docker container (API + web app) plus a MongoDB database. The easiest way to share it with the
team is Render (runs the container as it is) with a free MongoDB Atlas database.

## 1. Database: MongoDB Atlas
1. Sign up at https://www.mongodb.com/cloud/atlas and create a free (M0) cluster, region Mumbai.
2. Database Access: add a user with a strong password.
3. Network Access: add `0.0.0.0/0` (Render's addresses change).
4. Connect > Drivers: copy the connection string and add the database name, e.g.
   `mongodb+srv://crm:<password>@cluster0.xxxxx.mongodb.net/harmonica_crm?retryWrites=true&w=majority`

## 2. App: Render
1. Sign up at https://render.com with GitHub and allow access to the `harmonica-crm` repository.
2. New > Blueprint, pick the repository. Render reads `render.yaml`.
3. When asked, paste the Atlas string as `MONGO_URI`, and set `CLIENT_ORIGIN` to the app address Render shows
   (e.g. `https://kabani-group-crm.onrender.com`). `JWT_SECRET` is generated for you.
4. Deploy. The first start loads the demo data (`SEED_ON_START=true`); open the address and sign in.

Notes
- Free Render services sleep after about 15 minutes without visits; the next visit takes up to a minute to wake.
  A paid plan keeps it awake, which also keeps the follow-up automations running on time.
- After the team has tried it, set `SEED_ON_START=false`, change the demo passwords under Team & roles (or run the
  reset script, see README), and set the Docker build argument `VITE_SHOW_DEMO_LOGINS=false`.
- Every push to `main` redeploys automatically.

## Why not Vercel?
Vercel runs the API as short-lived functions. The CRM also runs a background worker (follow-up automations every
30 seconds), customer-tier refreshes every 6 hours and set-up jobs at start-up, which Vercel does not keep running.
It can be adapted (Vercel cron jobs calling a worker endpoint), but Render runs the existing container unchanged.
