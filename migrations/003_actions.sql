-- Private Reddit actions logged by the orca Chrome extension (upvote, join, share).
create table if not exists actions (
  id text primary key,                 -- account + kind + target, e.g. acct_x:upvote:t3_abc, so a repeat is one row
  account_id text not null references accounts(id),
  kind text not null check (kind in ('upvote', 'join', 'share')),
  target text not null,                -- t3_/t1_ id for upvote and share, subreddit name for join
  subreddit text,
  link text,
  at timestamptz not null default now(),
  undone_at timestamptz,               -- un-upvote or leave
  raw text                             -- the attribute values the extension saw, kept while we confirm them
);
create index if not exists actions_account_at_idx on actions (account_id, at desc);
