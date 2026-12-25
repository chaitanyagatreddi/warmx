import { sql } from "@/lib/db";

export type Account = {
  id: string;
  username: string;
  profile_url: string;
  created_at: string;
};

export type PostRow = {
  reddit_id: string;
  subreddit: string;
  posted_at: string;
  title: string;
  permalink: string;
  score: number | null;
  comment_count: number | null;
};

export type CommentRow = {
  reddit_id: string;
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
  snapshot_date: string;
  karma: number | null;
  post_count: number;
  comment_count: number;
  score_total: number | null;
  captured_at: string;
};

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

export async function getOverview() {
  const account = await getTrackedAccount();
  const [posts, comments, snapshots] = await Promise.all([
    sql<{ count: string }>("select count(*)::text as count from posts where account_id = $1", [account.id]),
    sql<{ count: string }>("select count(*)::text as count from comments where account_id = $1", [account.id]),
    sql<{ count: string }>("select count(*)::text as count from daily_snapshots where account_id = $1", [
      account.id,
    ]),
  ]);
  return {
    account,
    postCount: Number(posts[0]?.count ?? 0),
    commentCount: Number(comments[0]?.count ?? 0),
    snapshotCount: Number(snapshots[0]?.count ?? 0),
  };
}

export async function listPosts(): Promise<PostRow[]> {
  const account = await getTrackedAccount();
  return sql<PostRow>(
    `select reddit_id, subreddit, posted_at::text, title, permalink, score, comment_count
     from posts where account_id = $1 order by posted_at desc`,
    [account.id],
  );
}

export async function listComments(): Promise<CommentRow[]> {
  const account = await getTrackedAccount();
  return sql<CommentRow>(
    `select reddit_id, subreddit, commented_at::text, parent_post_id, parent_title, permalink, score, reply_count
     from comments where account_id = $1 order by commented_at desc`,
    [account.id],
  );
}

export async function listSnapshots(): Promise<SnapshotRow[]> {
  const account = await getTrackedAccount();
  return sql<SnapshotRow>(
    `select id, snapshot_date::text, karma, post_count, comment_count, score_total, captured_at::text
     from daily_snapshots where account_id = $1 order by snapshot_date desc`,
    [account.id],
  );
}
