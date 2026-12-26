import { sql } from "@/lib/db";
import { normalizeRedditUsername } from "@/lib/warmx";

// The orca Chrome extension posts here, one confirmed action per request. Locked by EXTENSION_KEY
// (header x-orca-key), separate from the Make key. Cloudflare Access needs a bypass rule for this path.

const KINDS = new Set(["upvote", "join", "share"]);

async function sameKey(given: string, expected: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(given)), crypto.subtle.digest("SHA-256", enc.encode(expected))]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

const text = (v: unknown, max = 300) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export async function POST(request: Request) {
  const expected = (process.env.EXTENSION_KEY ?? "").trim();
  if (expected.length < 24) return Response.json({ error: "Extension logging is not set up." }, { status: 503 });
  if (!(await sameKey(request.headers.get("x-orca-key") ?? "", expected))) {
    return Response.json({ error: "Wrong or missing key." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Send JSON." }, { status: 400 });
  }
  const username = normalizeRedditUsername(text(body.username) ?? "");
  const kind = text(body.kind);
  const target = text(body.target, 100);
  if (!username || !kind || !KINDS.has(kind) || !target) {
    return Response.json({ error: "Need username, kind (upvote, join, share) and target." }, { status: 400 });
  }
  const accounts = await sql<{ id: string }>("select id from accounts where lower(username) = lower($1)", [username]);
  if (!accounts[0]) return Response.json({ ignored: `u/${username} is not tracked in orca.` });

  const link = text(body.link, 500);
  const safeLink = link && /^https:\/\/(www\.)?reddit\.com\//.test(link) ? link : null;
  const id = `${accounts[0].id}:${kind}:${target.toLowerCase()}`;
  if (body.undo === true) {
    await sql("update actions set undone_at = now() where id = $1 and account_id = $2 and undone_at is null", [id, accounts[0].id]);
  } else {
    await sql(
      `insert into actions (id, account_id, kind, target, subreddit, link, raw) values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (id) do update set at = now(), undone_at = null, raw = excluded.raw`,
      [id, accounts[0].id, kind, target, text(body.subreddit, 100), safeLink, text(body.raw, 1000)],
    );
  }
  return Response.json({ ok: true, id });
}
