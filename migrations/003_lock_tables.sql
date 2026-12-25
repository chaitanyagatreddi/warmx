-- Row level security on, with no policies: Supabase's public web API can read nothing.
-- WarmX connects as the table owner, which row level security does not restrict.
alter table accounts enable row level security;
alter table posts enable row level security;
alter table comments enable row level security;
alter table daily_snapshots enable row level security;
alter table sync_runs enable row level security;
alter table schema_migrations enable row level security;
