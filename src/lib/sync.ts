import { executeRedditTool, listActiveRedditAccounts } from "@/lib/composio";
import { sql } from "@/lib/db";
import { parseComments, parsePosts, parseProfile, type ParsedComment, type ParsedPost } from "@/lib/reddit-parse";
import { getAccountById } from "@/lib/warmx";

export type SyncResult = {
  postsStored: number;
  commentsStored: number;
  karma: number | null;
  connectedAccountId: string;
};

export async function syncFirstPage(accountId: string): Promise<SyncResult> {
  const account = await getAccountById(accountId);
  if (!account) {
    throw new Error("That Reddit account is not tracked.");
  }
  const running = await sql<{ id: string }>(
    `select id from sync_runs
     where account_id = $1 and status = 'running' and started_at > now() - interval '10 minutes'
     limit 1`,
    [account.id],
  );
  if (running.length > 0) {
    throw new Error("A Reddit sync is already running.");
  }
  const runId = `sync_${Date.now()}`;
  await sql(
    "insert into sync_runs (id, account_id, status) values ($1, $2, $3)",
    [runId, account.id, "running"],
  );

  try {
    const redditAccounts = await listActiveRedditAccounts();
    if (redditAccounts.length === 0) {
      throw new Error("No active Reddit connection was found in Composio.");
    }
    if (redditAccounts.length > 1) {
      throw new Error("More than one active Reddit connection was found in Composio. WarmX will not guess which one to use.");
    }
    const connected = redditAccounts[0];
    if (!connected.userId) {
      throw new Error(
        "Composio did not return the dashboard Reddit connection user ID. WarmX stopped instead of guessing.",
      );
    }

    const [profilePayload, postsPayload, commentsPayload] = await Promise.all([
      executeRedditTool("REDDIT_GET_REDDIT_USER_ABOUT", connected, { username: account.username }),
      executeRedditTool("REDDIT_LIST_USER_ACTIVITY", connected, {
        username: account.username,
        activity_type: "submitted",
        sort: "new",
        limit: 100,
      }),
      executeRedditTool("REDDIT_LIST_USER_ACTIVITY", connected, {
        username: account.username,
        activity_type: "comments",
        sort: "new",
        limit: 100,
      }),
    ]);

    const profile = parseProfile(profilePayload);
    if (profile.username && profile.username.toLowerCase() !== account.username.toLowerCase()) {
      throw new Error(`Reddit returned u/${profile.username} for the requested account u/${account.username}.`);
    }

    const posts = parsePosts(postsPayload);
    const comments = parseComments(commentsPayload);

    await saveActivity(account.id, posts, comments, profile.karma);

    await sql(
      `update sync_runs
       set finished_at = now(), status = $2, posts_stored = $3, comments_stored = $4
       where id = $1`,
      [runId, "ok", posts.length, comments.length],
    );

    return {
      postsStored: posts.length,
      commentsStored: comments.length,
      karma: profile.karma,
      connectedAccountId: connected.id,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed.";
    await sql(
      "update sync_runs set finished_at = now(), status = $2, error = $3 where id = $1",
      [runId, "error", message],
    );
    throw error;
  }
}

/** Store posts and comments (new or updated) and today's snapshot. A null karma keeps what today's snapshot already has. */
export async function saveActivity(
  accountId: string,
  posts: ParsedPost[],
  comments: ParsedComment[],
  karma: number | null,
): Promise<void> {
  // One query per table, not per row: the Workers Free plan allows 50 subrequests per request and each
  // query opens a Hyperdrive connection. "distinct on" keeps one row per id, as ON CONFLICT rejects duplicates in a batch.
  if (posts.length > 0) {
    await sql(
      `insert into posts (reddit_id, account_id, subreddit, posted_at, title, permalink, score, comment_count)
       select distinct on (x."redditId") x."redditId", $1, x.subreddit, x."postedAt", x.title, x.permalink, x.score, x."commentCount"
       from jsonb_to_recordset($2::jsonb) as x("redditId" text, subreddit text, "postedAt" timestamptz, title text,
         permalink text, score integer, "commentCount" integer)
       on conflict (reddit_id) do update set
         subreddit = excluded.subreddit,
         posted_at = excluded.posted_at,
         title = excluded.title,
         permalink = excluded.permalink,
         score = excluded.score,
         comment_count = excluded.comment_count,
         captured_at = now()`,
      [accountId, JSON.stringify(posts)],
    );
  }

  if (comments.length > 0) {
    await sql(
      `insert into comments (reddit_id, account_id, subreddit, commented_at, parent_post_id, parent_title, permalink, score, reply_count)
       select distinct on (x."redditId") x."redditId", $1, x.subreddit, x."commentedAt", x."parentPostId", x."parentTitle",
         x.permalink, x.score, x."replyCount"
       from jsonb_to_recordset($2::jsonb) as x("redditId" text, subreddit text, "commentedAt" timestamptz,
         "parentPostId" text, "parentTitle" text, permalink text, score integer, "replyCount" integer)
       on conflict (reddit_id) do update set
         subreddit = excluded.subreddit,
         commented_at = excluded.commented_at,
         parent_post_id = excluded.parent_post_id,
         parent_title = excluded.parent_title,
         permalink = excluded.permalink,
         score = excluded.score,
         reply_count = excluded.reply_count,
         captured_at = now()`,
      [accountId, JSON.stringify(comments)],
    );
  }

  const counts = await sql<{ posts: string; comments: string; score_total: string | null }>(
    `select
       (select count(*)::text from posts where account_id = $1) as posts,
       (select count(*)::text from comments where account_id = $1) as comments,
       (select coalesce(sum(score), 0)::text from posts where account_id = $1) as score_total`,
    [accountId],
  );
  const snapshotDate = new Date().toISOString().slice(0, 10);
  await sql(
    `insert into daily_snapshots (id, account_id, snapshot_date, karma, post_count, comment_count, score_total)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (account_id, snapshot_date) do update set
       karma = coalesce(excluded.karma, daily_snapshots.karma),
       post_count = excluded.post_count,
       comment_count = excluded.comment_count,
       score_total = excluded.score_total,
       captured_at = now()`,
    [
      `snap_${accountId}_${snapshotDate}`,
      accountId,
      snapshotDate,
      karma,
      Number(counts[0]?.posts ?? 0),
      Number(counts[0]?.comments ?? 0),
      counts[0]?.score_total === null ? null : Number(counts[0]?.score_total ?? 0),
    ],
  );
}
