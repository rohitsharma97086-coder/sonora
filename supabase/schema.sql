-- SONORA optional Supabase schema (future account/sync version).
-- NOT connected to the current static app, which keeps data in localStorage.
-- Apply in the Supabase SQL editor of your own project. RLS ensures each
-- user can only access their own rows. Never put the service-role key in a
-- browser; a frontend integration would use the anon key + these policies.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('sonora', 'apple', 'jamendo', 'spotify')),
  provider_track_id text not null,
  title text not null,
  artist text not null,
  album text,
  artwork_url text,
  audio_url text,
  licence text,
  source text,
  attribution text,
  created_at timestamptz not null default now(),
  unique (user_id, provider, provider_track_id)
);

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.playlist_items (
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('sonora', 'apple', 'jamendo', 'spotify')),
  provider_track_id text not null,
  title text not null,
  artist text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (playlist_id, provider, provider_track_id)
);

create table if not exists public.favourite_artists (
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('sonora', 'apple', 'jamendo', 'spotify')),
  artist_name text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, provider, artist_name)
);

create table if not exists public.recently_played (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('sonora', 'apple', 'jamendo', 'spotify')),
  provider_track_id text not null,
  title text not null,
  artist text not null,
  played_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  volume numeric not null default 0.8 check (volume >= 0 and volume <= 1),
  shuffle boolean not null default false,
  repeat text not null default 'off' check (repeat in ('off', 'all', 'one')),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.saved_songs enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
alter table public.favourite_artists enable row level security;
alter table public.recently_played enable row level security;
alter table public.user_preferences enable row level security;

-- Owner-only access on every table.
create policy "own profile" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own saved songs" on public.saved_songs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own playlists" on public.playlists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own playlist items" on public.playlist_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own favourite artists" on public.favourite_artists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own recently played" on public.recently_played
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own preferences" on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists saved_songs_user_idx on public.saved_songs (user_id);
create index if not exists playlists_user_idx on public.playlists (user_id);
create index if not exists recently_played_user_idx on public.recently_played (user_id, played_at desc);
