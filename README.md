# WarmX

WarmX is GoHook's internal weekly proof-of-work report for Reddit account warmup.

This repo currently contains Milestone 1: local capture and storage.

## What Milestone 1 does

- Tracks Reddit account `u/Careful-Assistant481`
- Stores post IDs, comment IDs, permalinks, and timestamps
- Stores daily snapshots so weekly change can be calculated later
- Shows a Composio setup screen
- Does not fetch live Reddit data yet

## Run locally

```bash
npm install
env -u DATABASE_URL npm run dev -- --hostname 127.0.0.1 --port 43147
```

Open [http://127.0.0.1:43147](http://127.0.0.1:43147).

Local data is stored in `.pglite/`.

## Composio

Use a new Composio account on `gatreddi26@gmail.com`. After that account exists and Reddit is connected, add `COMPOSIO_API_KEY` through App Secrets. Do not commit the key.

## Later milestones

- Milestone 2: weekly client report, CSV export, PDF export
- Milestone 3: private-action log and data-source validation
