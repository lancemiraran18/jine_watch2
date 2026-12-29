-- Run once in Supabase > SQL Editor
create table if not exists playlists (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  video_ids jsonb not null default '[]',
  created_at timestamptz not null default now()
);
alter table playlists enable row level security;
create policy "anyone reads playlists" on playlists for select using (true);
create policy "admin edits playlists" on playlists for all to authenticated using (true) with check (true);
grant select on playlists to anon;
grant select, insert, update, delete on playlists to authenticated;
