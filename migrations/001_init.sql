create table if not exists accounts (
  id text primary key,
  username text not null unique,
  profile_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists posts (
  reddit_id text primary key,
  account_id text not null references accounts(id),
  subreddit text not null,
  posted_at timestamptz not null,
  title text not null,
  permalink text not null,
  score integer,
  comment_count integer,
  captured_at timestamptz not null default now()
);

create table if not exists comments (
  reddit_id text primary key,
  account_id text not null references accounts(id),
  subreddit text not null,
  commented_at timestamptz not null,
  parent_post_id text,
  parent_title text,
  permalink text not null,
  score integer,
  reply_count integer,
  captured_at timestamptz not null default now()
);

create table if not exists daily_snapshots (
  id text primary key,
  account_id text not null references accounts(id),
  snapshot_date date not null,
  karma integer,
  post_count integer not null default 0,
  comment_count integer not null default 0,
  score_total integer,
  captured_at timestamptz not null default now(),
  unique (account_id, snapshot_date)
);

create index if not exists posts_account_posted_at_idx on posts (account_id, posted_at desc);
create index if not exists comments_account_commented_at_idx on comments (account_id, commented_at desc);
create index if not exists daily_snapshots_account_date_idx on daily_snapshots (account_id, snapshot_date desc);

insert into accounts (id, username, profile_url)
values (
  'acct_careful_assistant481',
  'Careful-Assistant481',
  'https://www.reddit.com/user/Careful-Assistant481/'
)
on conflict (username) do nothing;
