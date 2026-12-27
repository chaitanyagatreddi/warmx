// Read-only: prints the latest fetch runs and newest stored comments.
// Run: DATABASE_URL=... node scripts/latest.mjs
import pg from "pg";

const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const runs = await c.query(
  `select a.username, r.started_at::text as started, r.status, r.comments_stored, left(coalesce(r.error, ''), 80) as error
     from sync_runs r join accounts a on a.id = r.account_id order by r.started_at desc limit 6`,
);
console.table(runs.rows);
const comments = await c.query(
  `select a.username, c.commented_at::text as at, c.subreddit, left(coalesce(c.parent_title, ''), 40) as title
     from comments c join accounts a on a.id = c.account_id order by c.commented_at desc limit 6`,
);
console.table(comments.rows);
await c.end();
