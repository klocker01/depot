# Depot

Private shelf for links and files. Sign in with Google, paste links, drop zips.

Next.js (App Router) + Auth.js. Links live in Postgres, uploads go to Vercel Blob.

## Setup

```
npm install
cp .env.example .env
npm run dev
```

The app won't start until `.env` has a database URL and the Google keys. See below.

## Google sign-in

In the Google Cloud console, under APIs & Services > Credentials:

1. Configure the OAuth consent screen. "External" is fine, add your own address as a test user.
2. Create credentials > OAuth client ID > Web application.
3. Authorized JavaScript origins:
   - `http://localhost:3000`
   - `https://<project>.vercel.app`
4. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<project>.vercel.app/api/auth/callback/google`

Client ID and secret go into `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`.

`AUTH_SECRET` is generated with `npx auth secret`.

Set `ALLOWED_EMAILS` to your own address. Without it every Google account on earth
can sign in and start filling the drive.

## Storage

Two Vercel things, both free at this scale:

- **Postgres** (Neon, via the Vercel Storage tab). Copy `DATABASE_URL` into `.env`.
  Tables are created on first request, no migrations to run.
- **Blob**, for the uploaded files. Create a store, copy `BLOB_READ_WRITE_TOKEN`.

Uploads go from the browser straight to Blob using a short-lived token; the API only
records the name, size and URL. That's deliberate: routing the bytes through the
serverless function would cap uploads at 4.5 MB, which a zip folder blows past.

Instead of copying tokens by hand you can run `vercel env pull .env` once the project
is linked.

## Deploy

```
npm i -g vercel
vercel
vercel --prod
```

Then in the project settings add the env vars: `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`,
`AUTH_SECRET`, `ALLOWED_EMAILS`, `AUTH_URL` (the full https URL of the deployment).
`DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` get added automatically when the storage
is connected to the project.

Don't forget to go back to Google and add the real domain to both URI lists.

## Layout

```
app/            pages + API routes
components/     the two panels
lib/db.ts       queries
auth.ts         Auth.js config, incl. the email allowlist
middleware.ts   redirects anonymous visitors to /login
```
