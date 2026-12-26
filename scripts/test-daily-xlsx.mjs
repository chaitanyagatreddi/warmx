// Checks the Excel export: valid zip, header, links clickable, totals.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { dailyXlsx } from "../src/lib/daily-xlsx.ts";

const bytes = dailyXlsx(
  {
    account: { username: "tester" },
    actions: [],
    items: [
      { kind: "comment", subreddit: "a", at: "2026-12-25T10:00:00Z", title: "t", permalink: "https://reddit.com/r/a/1?x=1&y=2", score: 2 },
      { kind: "post", subreddit: "b", at: "2026-12-25T11:00:00Z", title: "t", permalink: "https://reddit.com/r/b/2", score: 1 },
    ],
    karmaSeries: [{ date: "2026-12-26", karma: 5 }],
  },
  3,
  new Date("2026-12-26T12:00:00Z"),
);
const text = new TextDecoder().decode(bytes);
assert.equal(bytes[0], 0x50); // "PK" zip header
assert.match(text, /Link 2/);
assert.match(text, /x=1&amp;y=2/);
assert.match(text, /TargetMode="External"/);
assert.match(text, /<c r="B6" s="5"><v>1<\/v>/); // total posts
if (process.argv[2]) writeFileSync(process.argv[2], bytes);
console.log("daily xlsx check: all cases passed");
