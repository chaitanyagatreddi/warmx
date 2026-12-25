create table if not exists sync_runs (
  id text primary key,
  account_id text not null references accounts(id),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null,
  posts_stored integer not null default 0,
  comments_stored integer not null default 0,
  error text
);
