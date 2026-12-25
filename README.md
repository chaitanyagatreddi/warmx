# WarmX

WarmX is GoHook's internal weekly proof-of-work report for Reddit account warmup.

This repo currently contains Milestone 1: capture and storage.

## What Milestone 1 does

- Tracks Reddit account `u/Careful-Assistant481`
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

Local data is stored in `.pglite/`. This machine does not receive `COMPOSIO_API_KEY`, so live sync stays off locally unless that variable is present in the process environment.

## Composio

Use the Composio account on `gatreddi26@gmail.com` with Reddit connected. Add `COMPOSIO_API_KEY` through App Secrets. Do not commit the key.

WarmX lists active Reddit connections from Composio and refuses to guess if none or more than one are found. It also stops if the dashboard connection user ID is not returned.

## Later milestones

- Milestone 2: weekly client report, CSV export, PDF export
- Milestone 3: private-action log and data-source validation
