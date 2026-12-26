# orca Chrome extension

Logs private Reddit actions (upvote, join, share) on accounts tracked in orca. You do the action by hand; the extension only records it. Full spec: ../docs/extension-PRD.md.

## Install (unpacked)

1. Open chrome://extensions and turn on Developer mode.
2. Click "Load unpacked" and pick this extension folder.
3. Open the extension popup and paste the orca extension key.
4. Sign in to the client's Reddit account in the same Chrome.

## Use

- Work on reddit.com as normal. Each confirmed upvote, join or share is sent to orca.
- The popup shows the signed-in account and the last 10 logged actions.
- Temporary bans are added in orca, not here.

## Status

Built, untested on a live account. Post upvote and share detection still need a real test.
