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

## Make (started 25 Dec)

- **Milestone 1 done:** Make scenario "New scenario" (HTTP, Make a request) calls Monid `/v1/run` with Crawl4AI `/reddit/user` and got the 40 comments. Connection "WarmX Monid" holds a Monid key made only for Make; the API key box must read `Bearer monid_live_...`.
- **Milestone 2 code:** `POST /api/ingest?username=<name>` takes a Monid run response as the body, with header `x-warmx-key` = secret `MAKE_INGEST_KEY` (24+ characters). It stores posts, comments and karma with the same code the Sync button uses. When Cloudflare Access is turned on later, this one path must be left outside Access, or Make gets blocked.

- **Milestone 3 (25 Dec, 4 PM):** new Make scenario (id 9408110, still named "New scenario") runs on demand only: HTTP GET account list -> Iterator -> Monid Crawl4AI kind "both" (posts + comments in one call) -> POST to /api/ingest?username={{2.Value}}. Tested green. Ingest now saves posts and comments in one query each (Workers Free allows 50 subrequests per request; 47 rows used to break it).
- **25 Dec 4:15 PM:** steps 5 (Monid AnyAPI karma) and 6 (send karma to ingest) added. Step 6 fails: AnyAPI on Monid answers 202 RUNNING with no output, so add a ~10 s Sleep and GET /v1/runs/{runId} before sending, or use a synchronous karma tool.
- **Requirement:** WarmX must allow deleting tracked accounts too (adding exists).
- **Left in milestone 3:** karma step (AnyAPI /reddit.profile via Monid, then send to ingest), Retry error handler on the Monid steps, rename scenario to "WarmX sync", swap the ingest key.

## Next

1. Switch the Reddit source, using a separate Monid key for WarmX.
2. First real sync, then add the other 4 accounts.
3. Weekly report (owner has a design in mind).
4. Rebuild the screens in React to match GoHook.

## Watch out

- Cache Components must stay off: pages crash on Workers with it on.
- Secrets live in `~/.claude/secrets.zsh` and in Cloudflare. The database password needs single quotes there because it contains a shell character.
