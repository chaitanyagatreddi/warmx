# WarmX

WarmX is GoHook's internal weekly proof-of-work report for Reddit account warmup.

This repo currently contains Milestone 1: capture and storage.

## What Milestone 1 does

- Tracks up to 5 Reddit accounts, starting with `u/Careful-Assistant481`
- Adds an account from its Reddit profile URL and stores that account’s public posts, comments, and karma
- Stores post IDs, comment IDs, permalinks, and timestamps
- Stores daily snapshots so weekly change can be calculated later
- Reads Reddit through Composio
- First sync stores only the first page of posts and the first page of comments

## Run locally

Needs a Postgres database (the WarmX Supabase project). Put the settings in `.dev.vars` (never committed):

```
DATABASE_URL=postgresql://...pooler.supabase.com:6543/postgres
COMPOSIO_API_KEY=ak_...
```

```bash
npm install
npm run migrate   # creates the tables; use the session pooler address (port 5432) for this
npm run dev
```

Locally you are signed in as `dev@localhost`. A deployed Worker without Cloudflare Access settings stays signed out.

## Deploy (Cloudflare Workers)

Secrets go to Cloudflare with `npx wrangler secret put NAME`: `DATABASE_URL`, `COMPOSIO_API_KEY`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`.

The build needs a local database address for Hyperdrive (Cloudflare's tools ask for it even when building), set from the secrets file rather than stored here:

```bash
export CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="postgresql://postgres.zvmyyydklkmajshjoyrr:<url-encoded password>@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
npm run deploy
```

Sign-in is Cloudflare Access in front of the Worker. WarmX checks the Access token on every page and API call.

## Composio

Use the Composio account on `gatreddi26@gmail.com` with Reddit connected. Add the Platform project API key that starts with `ak_` as `COMPOSIO_API_KEY` through App Secrets. A Connect key that starts with `ck_` is for MCP clients and cannot list connected accounts. Do not commit the key.

WarmX lists active Reddit connections from Composio and refuses to guess if none or more than one are found. It also stops if the dashboard connection user ID is not returned.

One connected Reddit account is enough to read another public profile’s posts, comments, and karma. WarmX does not ask each warmup account to log in. Private Reddit history stays unavailable unless the connected account is allowed to see it.

## Later milestones

- Milestone 2: weekly client report, CSV export, PDF export
- Milestone 3: private-action log and data-source validation
