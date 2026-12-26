# orca Chrome extension: PRD

## Problem

Public Reddit data (Monid, FetchLayer) gives posts, comments and karma. It cannot give the private actions the warmup work depends on: upvotes given, subreddits joined, shares and temporary bans. Today the Reddit manager logs these by hand in a Google Sheet, and orca never sees them. Clients and partners (Hardeep for Liran) only get half the proof of work.

## Goal

Every private action done on a tracked account shows up in orca, dated and linked, with no manual logging.

## Users

- Operator: Chaitanya or the Reddit manager, signed in to the client's Reddit account in Chrome.
- Viewer: the client or partner reading orca (example: Hardeep, scoped to Liran_Rosenfeld).

## What it logs

| Action | Source | Data |
|---|---|---|
| Upvoted | vote button on a post or comment | link, subreddit, time |
| Joined | Join button on a subreddit | subreddit, time |
| Shared | share menu action | link, subreddit, time |
| Temporary ban | manual form in orca (bans arrive by inbox) | subreddit, start, duration, reason |

Rules:
- Log only after the button state actually changes, not on click.
- Removing an upvote or leaving a subreddit marks the earlier row as undone.
- Only accounts already tracked in orca are logged. Anything else is ignored.

## How it works

1. The operator does the action by hand on reddit.com. The extension never clicks or posts.
2. A content script reads the signed-in username and watches vote, join and share state.
3. Each confirmed action is sent to orca at POST /api/actions with its own key (EXTENSION_KEY), separate from the Make key.
4. If orca can't be reached, the action is queued and retried.
5. orca stores it in a new actions table and shows it in Stored activity, the report, CSV and Excel exports, and scoped views.

## Popup

- Signed-in Reddit account and whether orca tracks it
- Last 10 logged actions
- orca key field (pasted once by the operator)

## Out of scope

- Reading the upvoted list after the fact
- Chrome Web Store publishing (loaded unpacked)
- Other browsers
- Any automated Reddit action

## Risks

- Reddit can change its page code and break detection. Step 0 checks this before building.
- The extension key sits in the operator's browser. It can only add actions for tracked accounts, and it can be rotated.

## Done when

- Upvote, un-upvote, join, leave and share on Liran's account each produce the right row in orca.
- The 5 upvotes on the manager's sheet can be reproduced through the extension.
- Hardeep's view shows Liran's actions only.

## Findings (2026-12-26, from saved reddit.com pages)

- Signed-in user: `shreddit-app` attribute `logged-in-username`.
- Comment votes: `shreddit-comment-action-row` carries `vote-state` (seen as `NONE`). The value when upvoted is not confirmed; the extension sends the raw before/after so the first real upvote confirms it.
- Post votes: the vote row loads after the page inside a shadow root. The extension checks the clicked button's `aria-pressed` a second later and only logs a real change. Unconfirmed until tested.
- Join: `shreddit-join-button` gets a `subscribed` attribute when joined (confirmed by joining r/digitalnomad).
- Chrome: content scripts can't call orca cross-origin, so the background service worker sends, with host permission for orca. orca's `/api/actions` needs a Cloudflare Access bypass rule, like the Make ingest route.
