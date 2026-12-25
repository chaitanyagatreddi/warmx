// Checks that a Reddit 429 turns into "busy, retry later" and any other failure shows its real reason.
import assert from "node:assert/strict";
import { executeRedditTool, RedditBusyError, secondsUntilRedditRefill } from "../src/lib/composio.ts";

process.env.COMPOSIO_API_KEY = "ak_test";
const account = { id: "ca_x", userId: "u", status: "ACTIVE", alias: null };
let reply;
globalThis.fetch = async () => Response.json(reply);
const run = () => executeRedditTool("REDDIT_GET_REDDIT_USER_ABOUT", account, {});

reply = { successful: false, error: "", data: { status_code: 429, http_error: "429 Client Error", message: "" } };
await assert.rejects(run, (e) => e instanceof RedditBusyError && e.retryAfter > 0 && e.retryAfter <= 603);
reply = { successful: false, error: "", data: { status_code: 403, http_error: "403 Forbidden" } };
await assert.rejects(run, (e) => !(e instanceof RedditBusyError) && /403 Forbidden/.test(e.message));
reply = { successful: true, data: { name: "x" } };
assert.deepEqual(await run(), { name: "x" });
assert.equal(secondsUntilRedditRefill(Date.UTC(2026, 11, 25, 8, 0, 6)), 597);
assert.equal(secondsUntilRedditRefill(Date.UTC(2026, 11, 25, 8, 9, 59)), 4);
console.log("busy check: all cases passed");
