// Checks the one-row-per-day CSV: empty days, totals, subreddits, links, karma.
import assert from "node:assert/strict";
import { dailyRows } from "../src/lib/daily-csv.ts";

const rows = dailyRows(
  {
    actions: [
      { kind: "upvote", target: "t3_x", subreddit: "a", link: null, at: "2026-12-25T10:00:00Z" },
      { kind: "join", target: "b", subreddit: "b", link: null, at: "2026-12-25T11:00:00Z" },
    ],
    items: [
      { kind: "comment", subreddit: "a", at: "2026-12-25T10:00:00Z", title: "t", permalink: "https://r/1", score: 2 },
      { kind: "post", subreddit: "b", at: "2026-12-25T11:00:00Z", title: "t", permalink: "https://r/2", score: 1 },
    ],
    karmaSeries: [{ date: "2026-12-26", karma: 5 }],
  },
  3,
  new Date("2026-12-26T12:00:00Z"),
);
assert.equal(rows.length, 4);
assert.deepEqual(rows[1], ["2026-12-24", 0, 0, 0, "", "", "", 0, ""]);
assert.deepEqual(rows[2], ["2026-12-25", 1, 1, 3, "", "r/a r/b", "https://r/1 https://r/2", 1, "r/b"]);
assert.equal(rows[3][4], 5);
console.log("daily csv check: all cases passed");
