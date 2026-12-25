# WarmX status, 25 Dec 2026

Internal GoHook tool for now, not for clients. All work is on the `cloudflare` branch; `main` is the old Cursor-hosted version.

## Done

- **Hosting:** runs on Cloudflare Workers as `warmx` (warmx.gatreddi26.workers.dev). Shut to everyone until a sign-in lock is added.
- **Database:** its own Supabase project (`zvmyyydklkmajshjoyrr`), separate from GoHook. Three migrations applied. Tables are locked from Supabase's public API.
- **Sign-in code:** checks Cloudflare Access tokens on every page and API call. Tested with real and tampered tokens (`npm test`).
- **Composio:** its own `warmx` project with one Reddit connection, u/Careful-Assistant481, `history` permission on.
- **Retry:** when Reddit is busy, the Sync button waits for the next refill and tries again by itself.
- **Local use:** runs on the Mac at localhost:43147 against the same database.

## On hold

- **Cloudflare Access (Zero Trust):** needs the free plan turned on, which asks for payment details. To do when there are more clients.
- **First real sync:** nothing stored yet when this was written.

## Reddit data sources, tested 25 Dec on u/Careful-Assistant481

| Source | Result |
| --- | --- |
| Composio | Works, but its Reddit app is shared: 1,000 calls per 10 minutes across customers, used up in about 4 minutes. Fails often. |
| Crawl4AI via Monid | 7 posts, 40 comments, links and scores right, negatives included. 2 of 4 calls failed with "try again" (free). No karma. $0.00048 a call. |
| FetchLayer | Fast, has karma and removed posts. Its comment list drops the minus sign: -5 shows as +5. $1.99 per 1,000. |
| AnyAPI via Monid | Not tested. Its description says comments have no links. |
| Zernio | Needs your own approved Reddit app since 19 Oct 2026. |

Chosen: Crawl4AI via Monid, with retries. Karma from Monid's free Reddit profile tool (not tested yet). Not built yet; Make is being checked first.

## Next

1. Switch the Reddit source, using a separate Monid key for WarmX.
2. First real sync, then add the other 4 accounts.
3. Weekly report (owner has a design in mind).
4. Rebuild the screens in React to match GoHook.

## Watch out

- Cache Components must stay off: pages crash on Workers with it on.
- Secrets live in `~/.claude/secrets.zsh` and in Cloudflare. The database password needs single quotes there because it contains a shell character.
