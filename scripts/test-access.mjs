// Checks the Cloudflare Access token check: a good token passes, anything tampered with fails.
// Run: node --experimental-strip-types scripts/test-access.mjs
import assert from "node:assert/strict";
import { verifyAccessToken } from "../src/lib/access.ts";

const team = "https://example.cloudflareaccess.com";
const aud = "aud-tag";
const now = Math.floor(Date.now() / 1000);

const pair = await crypto.subtle.generateKey(
  { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
  true,
  ["sign", "verify"],
);
const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1" };
const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");

async function token(claims, kid = "k1", key = pair.privateKey) {
  const head = enc({ alg: "RS256", kid });
  const body = enc(claims);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${Buffer.from(sig).toString("base64url")}`;
}

const good = { aud: [aud], iss: team, exp: now + 300, email: "owner@example.com" };
const check = async (t) => verifyAccessToken(t, team, aud, [jwk]);

assert.deepEqual(await check(await token(good)), { verified: true, email: "owner@example.com" });
assert.equal((await check(await token({ ...good, aud: ["other"] }))).verified, false);
assert.equal((await check(await token({ ...good, iss: "https://evil.example" }))).verified, false);
assert.equal((await check(await token({ ...good, exp: now - 3600 }))).verified, false);
assert.equal((await check(await token(good, "k2"))).verified, false);
const other = await crypto.subtle.generateKey(
  { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
  true,
  ["sign"],
);
assert.equal((await check(await token(good, "k1", other.privateKey))).verified, false);
const t = await token(good);
const [h, , s] = t.split(".");
assert.equal((await check(`${h}.${enc({ ...good, email: "attacker@example.com" })}.${s}`)).verified, false);
assert.equal((await check("not-a-token")).verified, false);
console.log("access check: all cases passed");
