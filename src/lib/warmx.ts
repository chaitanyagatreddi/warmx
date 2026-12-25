import { sql } from "@/lib/db";

export const MAX_ACCOUNTS = 5;
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,20}$/;

export type Account = {
  id: string;
  username: string;
  profile_url: string;
  created_at: string;
};

export type AccountOverview = Account & {
  postCount: number;
  commentCount: number;
  snapshotCount: number;
};

export type PostRow = {
  reddit_id: string;
  username: string;
  subreddit: string;
  posted_at: string;
  title: string;
  permalink: string;
  score: number | null;
  comment_count: number | null;
};

export type CommentRow = {
  reddit_id: string;
  username: string;
  subreddit: string;
  commented_at: string;
  parent_post_id: string | null;
  parent_title: string | null;
  permalink: string;
  score: number | null;
  reply_count: number | null;
};

export type SnapshotRow = {
  id: string;
  username: string;
  snapshot_date: string;
  karma: number | null;
  post_count: number;
  comment_count: number;
  score_total: number | null;
  captured_at: string;
};

export type SyncRunRow = {
  account_id: string;
  status: string;
  error: string | null;
  finished_at: string | null;
  posts_stored: number;
  comments_stored: number;
};

export function normalizeRedditUsername(input: string): string | null {
  let value = input.trim();
  if (/^(www\.|old\.)?reddit\.com\//i.test(value)) {
    value = `https://${value}`;
  }
  if (value.startsWith("https://") || value.startsWith("http://")) {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      if (host !== "reddit.com" && host !== "www.reddit.com" && host !== "old.reddit.com") {
        return null;
      }
      const parts = url.pathname.split("/").filter(Boolean);
      const userIndex = parts.findIndex((part) => part === "user" || part === "u");
      value = userIndex >= 0 ? (parts[userIndex + 1] ?? "") : "";
    } catch {
      return null;
    }
  }
  value = value.replace(/^\/?u\//i, "").replace(/\/$/, "");
  if (!USERNAME_PATTERN.test(value)) {
    return null;
  }
  return value;
}

export async function listAccounts(): Promise<Account[]> {
  return sql<Account>(
    "select id, username, profile_url, created_at::text from accounts order by created_at asc, username asc",
  );
}

export async function getAccountById(accountId: string): Promise<Account | null> {
  const rows = await sql<Account>(
    "select id, username, profile_url, created_at::text from accounts where id = $1",
    [accountId],
  );
  return rows[0] ?? null;
}

export async function getTrackedAccount(): Promise<Account> {
  const rows = await sql<Account>(
    "select id, username, profile_url, created_at::text from accounts where username = $1",
    ["Careful-Assistant481"],
  );
  const account = rows[0];
  if (!account) {
    throw new Error("Tracked Reddit account is missing from storage.");
  }
  return account;
}

export async function addAccount(usernameInput: string): Promise<Account> {
  const username = normalizeRedditUsername(usernameInput);
  if (!username) {
    throw new Error("Paste a Reddit profile URL, such as https://www.reddit.com/user/Careful-Assistant481/.");
  }

  const existing = await sql<Account>(
    "select id, username, profile_url, created_at::text from accounts where lower(username) = lower($1)",
    [username],
  );
  if (existing[0]) {
    throw new Error(`u/${existing[0].username} is already tracked.`);
  }

  const countRows = await sql<{ count: string }>("select count(*)::text as count from accounts");
  const count = Number(countRows[0]?.count ?? 0);
  if (count >= MAX_ACCOUNTS) {
    throw new Error(`WarmX can track ${MAX_ACCOUNTS} accounts for now.`);
  }

  const id = `acct_${username.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
  const profileUrl = `https://www.reddit.com/user/${username}/`;
  await sql("insert into accounts (id, username, profile_url) values ($1, $2, $3)", [
    id,
    username,
    profileUrl,
  ]);
  const created = await getAccountById(id);
  if (!created) {
    throw new Error("The account was saved, but WarmX could not read it back.");
  }
  return created;
}

export async function getLatestSyncRuns(): Promise<Record<string, SyncRunRow>> {
  const rows = await sql<SyncRunRow>(
    `select distinct on (account_id)
       account_id, status, error, finished_at::text, posts_stored, comments_stored
     from sync_runs
     order by account_id, started_at desc`,
  );
  return Object.fromEntries(rows.map((row) => [row.account_id, row]));
}

export async function getOverview() {
  const accounts = await listAccounts();
  const overviews: AccountOverview[] = [];
  for (const account of accounts) {
    const [posts, comments, snapshots] = await Promise.all([
      sql<{ count: string }>("select count(*)::text as count from posts where account_id = $1", [account.id]),
      sql<{ count: string }>("select count(*)::text as count from comments where account_id = $1", [account.id]),
      sql<{ count: string }>("select count(*)::text as count from daily_snapshots where account_id = $1", [
        account.id,
      ]),
    ]);
    overviews.push({
      ...account,
      postCount: Number(posts[0]?.count ?? 0),
      commentCount: Number(comments[0]?.count ?? 0),
      snapshotCount: Number(snapshots[0]?.count ?? 0),
    });
  }

  return {
    accounts: overviews,
    accountCount: overviews.length,
    remainingSlots: Math.max(0, MAX_ACCOUNTS - overviews.length),
    postCount: overviews.reduce((sum, account) => sum + account.postCount, 0),
    commentCount: overviews.reduce((sum, account) => sum + account.commentCount, 0),
    snapshotCount: overviews.reduce((sum, account) => sum + account.snapshotCount, 0),
  };
}

export async function listPosts(): Promise<PostRow[]> {
  return sql<PostRow>(
    `select posts.reddit_id, accounts.username, posts.subreddit, posts.posted_at::text, posts.title,
            posts.permalink, posts.score, posts.comment_count
     from posts
     join accounts on accounts.id = posts.account_id
     order by posts.posted_at desc`,
  );
}

export async function listComments(): Promise<CommentRow[]> {
  return sql<CommentRow>(
    `select comments.reddit_id, accounts.username, comments.subreddit, comments.commented_at::text,
            comments.parent_post_id, comments.parent_title, comments.permalink, comments.score, comments.reply_count
     from comments
     join accounts on accounts.id = comments.account_id
     order by comments.commented_at desc`,
  );
}

export async function listSnapshots(): Promise<SnapshotRow[]> {
  return sql<SnapshotRow>(
    `select daily_snapshots.id, accounts.username, daily_snapshots.snapshot_date::text, daily_snapshots.karma,
            daily_snapshots.post_count, daily_snapshots.comment_count, daily_snapshots.score_total,
            daily_snapshots.captured_at::text
     from daily_snapshots
     join accounts on accounts.id = daily_snapshots.account_id
     order by daily_snapshots.snapshot_date desc, accounts.username asc`,
  );
}

export async function deleteAccount(accountId: string): Promise<boolean> {
  // ponytail: no FK cascade in schema, so children go first; wrap in a transaction if partial deletes ever bite
  for (const table of ["sync_runs", "daily_snapshots", "comments", "posts"]) {
    await sql(`delete from ${table} where account_id = $1`, [accountId]);
  }
  const rows = await sql<{ id: string }>("delete from accounts where id = $1 returning id", [accountId]);
  return rows.length > 0;
}

export type ActivityItem = {
  kind: "post" | "comment";
  subreddit: string;
  at: string;
  title: string;
  permalink: string;
  score: number | null;
};

export type AccountReport = {
  account: Account;
  days: number;
  karma: number | null;
  karmaChange: number | null;
  posts: number;
  comments: number;
  upvotes: number;
  subreddits: { name: string; count: number }[];
  items: ActivityItem[];
  lastFetched: string | null;
  activeDays: number;
  removed: number;
  top: ActivityItem | null;
  karmaSeries: { date: string; karma: number }[];
};

const REMOVED = /\[\s*(removed|deleted)|removed by (moderator|reddit)/i;

export async function getAccountReport(accountId: string, days = 7): Promise<AccountReport | null> {
  const account = await getAccountById(accountId);
  if (!account) return null;
  const [items, snaps, sync] = await Promise.all([
    sql<ActivityItem>(
      `select 'post' as kind, subreddit, posted_at::text as at, title, permalink, score
         from posts where account_id = $1 and posted_at > now() - make_interval(days => $2)
       union all
       select 'comment', subreddit, commented_at::text, coalesce(parent_title, 'Comment'), permalink, score
         from comments where account_id = $1 and commented_at > now() - make_interval(days => $2)
       order by at desc`,
      [accountId, days],
    ),
    sql<{ karma: number | null; snapshot_date: string }>(
      `select karma, snapshot_date::text from daily_snapshots
        where account_id = $1 and karma is not null order by snapshot_date desc limit 60`,
      [accountId],
    ),
    sql<{ finished_at: string | null }>(
      "select max(finished_at)::text as finished_at from sync_runs where account_id = $1 and status <> 'error'",
      [accountId],
    ),
  ]);

  const karma = snaps[0]?.karma ?? null;
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const before = snaps.find((s) => s.snapshot_date <= cutoff);
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.subreddit, (counts.get(item.subreddit) ?? 0) + 1);

  return {
    account,
    days,
    karma,
    karmaChange: karma !== null && before?.karma != null ? karma - before.karma : null,
    posts: items.filter((i) => i.kind === "post").length,
    comments: items.filter((i) => i.kind === "comment").length,
    upvotes: items.reduce((sum, i) => sum + (i.score ?? 0), 0),
    subreddits: [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    items,
    lastFetched: sync[0]?.finished_at ?? null,
    activeDays: new Set(items.map((i) => i.at.slice(0, 10))).size,
    removed: items.filter((i) => REMOVED.test(i.title)).length,
    top: items.reduce<ActivityItem | null>((best, i) => ((i.score ?? 0) > (best?.score ?? -Infinity) ? i : best), null),
    karmaSeries: snaps
      .filter((s) => s.snapshot_date > cutoff && s.karma !== null)
      .map((s) => ({ date: s.snapshot_date, karma: s.karma as number }))
      .reverse(),
  };
}
