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

```bash
npm install
env -u DATABASE_URL npm run dev -- --hostname 127.0.0.1 --port 43147
```

Open [http://127.0.0.1:43147](http://127.0.0.1:43147).

Local data is stored in `.pglite/`. App Secret values do not reach this preview, so live sync stays off here even after `COMPOSIO_API_KEY` is saved. The published app receives the bound secret and can run live sync.

Published WarmX uses Grok Build sign-in. Local preview uses a simulated viewer named Dev Viewer.

## Composio

Use the Composio account on `gatreddi26@gmail.com` with Reddit connected. Add the Platform project API key that starts with `ak_` as `COMPOSIO_API_KEY` through App Secrets. A Connect key that starts with `ck_` is for MCP clients and cannot list connected accounts. Do not commit the key.

WarmX lists active Reddit connections from Composio and refuses to guess if none or more than one are found. It also stops if the dashboard connection user ID is not returned.

One connected Reddit account is enough to read another public profile’s posts, comments, and karma. WarmX does not ask each warmup account to log in. Private Reddit history stays unavailable unless the connected account is allowed to see it.

## Later milestones

- Milestone 2: weekly client report, CSV export, PDF export
- Milestone 3: private-action log and data-source validation
