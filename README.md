# WarmX

WarmX is GoHook's internal weekly proof-of-work report for Reddit account warmup.

This repo currently contains Milestone 1: capture and storage.

## What Milestone 1 does

- Tracks up to 5 Reddit accounts, starting with `u/Careful-Assistant481`
- Adds and deletes accounts from a Reddit profile URL
- Stores post IDs, comment IDs, permalinks, and timestamps
- Stores daily snapshots so weekly change can be calculated later
- Reads Reddit through Make: the "WarmX sync" scenario calls Monid and posts each account's activity to `/api/ingest` (run manually)
- Report per account for 7 or 30 days, with CSV and PDF download

## Run locally

Needs a Postgres database (the WarmX Supabase project). Put the settings in `.dev.vars` (never committed):

```
DATABASE_URL=postgresql://...pooler.supabase.com:6543/postgres
```

```bash
npm install
npm run migrate   # creates the tables; use the session pooler address (port 5432) for this
npm run dev
```

Locally you are signed in as `dev@localhost`. A deployed Worker without Cloudflare Access settings stays signed out.

## Deploy (Cloudflare Workers)

Secrets go to Cloudflare with `npx wrangler secret put NAME`: `DATABASE_URL`, `MAKE_INGEST_KEY`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`.

The build needs a local database address for Hyperdrive (Cloudflare's tools ask for it even when building), set from the secrets file rather than stored here:

```bash
export CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="postgresql://postgres.zvmyyydklkmajshjoyrr:<url-encoded password>@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
npm run deploy
```

Sign-in is Cloudflare Access in front of the Worker. WarmX checks the Access token on every page and API call.

## Later milestones

- Milestone 2: weekly client report, CSV export, PDF export
- Milestone 3: private-action log and data-source validation
