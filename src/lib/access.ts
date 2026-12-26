// Who is signed in, read from Cloudflare Access.
// Access sits in front of the Worker and signs every request it lets through with a JWT in the
// Cf-Access-Jwt-Assertion header. We check that signature against the team's public keys, so a
// request that skipped Access (or forged the header) is treated as signed out.
// Settings: CF_ACCESS_TEAM_DOMAIN (https://<team>.cloudflareaccess.com) and CF_ACCESS_AUD (the app's AUD tag).

export type Viewer = { verified: true; email: string } | { verified: false; reason: string };

type Jwk = JsonWebKey & { kid?: string };

// ponytail: certs cached per isolate for 1 hour; Access rotates keys rarely and keeps the old one valid meanwhile.
let certs: { url: string; keys: Jwk[]; at: number } | null = null;

async function teamKeys(team: string): Promise<Jwk[]> {
  const url = `${team}/cdn-cgi/access/certs`;
  if (certs && certs.url === url && Date.now() - certs.at < 3_600_000) {
    return certs.keys;
  }
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Cloudflare Access keys could not be read (HTTP ${res.status}).`);
  }
  const keys = ((await res.json()) as { keys?: Jwk[] }).keys ?? [];
  certs = { url, keys, at: Date.now() };
  return keys;
}

function b64url(part: string): Uint8Array<ArrayBuffer> {
  const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export async function verifyAccessToken(
  token: string,
  team: string,
  aud: string,
  keys: Jwk[],
  now = Date.now() / 1000,
): Promise<Viewer> {
  const parts = token.split(".");
  if (parts.length !== 3) return { verified: false, reason: "malformed token" };
  let header: { alg?: string; kid?: string };
  let claims: { aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string };
  try {
    header = JSON.parse(new TextDecoder().decode(b64url(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(b64url(parts[1])));
  } catch {
    return { verified: false, reason: "malformed token" };
  }
  if (header.alg !== "RS256") return { verified: false, reason: "unexpected algorithm" };
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return { verified: false, reason: "unknown signing key" };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64url(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  );
  if (!ok) return { verified: false, reason: "bad signature" };
  const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!auds.includes(aud)) return { verified: false, reason: "wrong audience" };
  if (claims.iss !== team) return { verified: false, reason: "wrong issuer" };
  if (typeof claims.exp !== "number" || claims.exp < now - 60) return { verified: false, reason: "expired" };
  if (typeof claims.nbf === "number" && claims.nbf > now + 60) return { verified: false, reason: "not yet valid" };
  if (!claims.email) return { verified: false, reason: "no email" };
  return { verified: true, email: claims.email };
}

export async function viewerFrom(headers: Headers): Promise<Viewer> {
  if (process.env.WARMX_OPEN === "1") return { verified: true, email: "open@warmx" };
  const team = (process.env.CF_ACCESS_TEAM_DOMAIN ?? "").trim().replace(/\/+$/, "");
  const aud = (process.env.CF_ACCESS_AUD ?? "").trim();
  if (!team || !aud) {
    // Local `next dev` only. A deployed Worker without these settings stays signed out.
    if (process.env.NODE_ENV === "development") return { verified: true, email: "dev@localhost" };
    return { verified: false, reason: "Cloudflare Access is not set up" };
  }
  const token = headers.get("cf-access-jwt-assertion") ?? "";
  if (!token) return { verified: false, reason: "missing Access token" };
  try {
    return await verifyAccessToken(token, team, aud, await teamKeys(team));
  } catch (error) {
    return { verified: false, reason: error instanceof Error ? error.message : "Access check failed" };
  }
}

/** For route handlers: the signed-in viewer, or a 401 response to return as is. */
export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const viewer = await viewerFrom(request.headers);
  if (!viewer.verified) {
    return Response.json({ error: "Sign in through Cloudflare Access first." }, { status: 401 });
  }
  return viewer;
}

// Viewers listed here only see these Reddit accounts and can't add, delete or fetch. Everyone else sees all.
const SCOPES: Record<string, string[]> = {
  "hardeep@crayonpanda.io": ["Liran_Rosenfeld"],
};

/** The usernames this viewer may see, or null for all. */
export function scopeOf(viewer: Viewer): string[] | null {
  return viewer.verified ? (SCOPES[viewer.email.toLowerCase()] ?? null) : [];
}

export function canSee(viewer: Viewer, username: string): boolean {
  const scope = scopeOf(viewer);
  return scope === null || scope.some((u) => u.toLowerCase() === username.toLowerCase());
}
