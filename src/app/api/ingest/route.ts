import { sql } from "@/lib/db";
import { parseMonidRun } from "@/lib/reddit-parse";
import { saveActivity } from "@/lib/sync";
import { normalizeRedditUsername } from "@/lib/warmx";

// GET returns the tracked usernames. Make sends each Monid answer here: POST /api/ingest?username=<name>, body = the Monid run response,
// header x-warmx-key = MAKE_INGEST_KEY. This is the only route that skips Cloudflare Access; the key is its lock.

async function sameKey(given: string, expected: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(given)),
    crypto.subtle.digest("SHA-256", enc.encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/** null when the request carries the right key, otherwise the response to send back. */
async function refuse(request: Request): Promise<Response | null> {
  const expected = (process.env.MAKE_INGEST_KEY ?? "").trim();
  if (expected.length < 24) {
    return Response.json({ error: "Ingest is not set up." }, { status: 503 });
  }
  if (!(await sameKey(request.headers.get("x-warmx-key") ?? "", expected))) {
    return Response.json({ error: "Wrong or missing key." }, { status: 401 });
  }
  return null;
}

/** The tracked accounts, for Make to loop over. */
export async function GET(request: Request) {
  const refused = await refuse(request);
  if (refused) return refused;
  const rows = await sql<{ username: string }>("select username from accounts order by created_at");
  return Response.json({ usernames: rows.map((r) => r.username) });
}

export async function POST(request: Request) {
  const refused = await refuse(request);
  if (refused) return refused;
  const username = normalizeRedditUsername(new URL(request.url).searchParams.get("username") ?? "");
  if (!username) {
    return Response.json({ error: "Add ?username= with a Reddit username." }, { status: 400 });
  }
  const accounts = await sql<{ id: string }>("select id from accounts where lower(username) = lower($1)", [username]);
  if (!accounts[0]) {
    return Response.json({ error: `u/${username} is not tracked in GoWarm.` }, { status: 404 });
  }
  let parsed;
  try {
    parsed = parseMonidRun(await request.text());
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not read the body." }, { status: 400 });
  }
  const runId = `make_${Date.now()}`;
  await saveActivity(accounts[0].id, parsed.posts, parsed.comments, parsed.karma);
  await sql(
    `insert into sync_runs (id, account_id, status, finished_at, posts_stored, comments_stored, error)
     values ($1, $2, $3, now(), $4, $5, $6)`,
    [runId, accounts[0].id, parsed.incomplete ? "partial" : "ok", parsed.posts.length, parsed.comments.length, parsed.incomplete],
  );
  return Response.json({
    username,
    postsStored: parsed.posts.length,
    commentsStored: parsed.comments.length,
    karma: parsed.karma,
    incomplete: parsed.incomplete !== null,
  });
}
