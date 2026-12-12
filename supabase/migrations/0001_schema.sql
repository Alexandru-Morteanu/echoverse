-- SoundBridge schema (PLAN.md §6.1). Apply in the Supabase SQL Editor or with the Supabase CLI.

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('artist','label','organizer')),
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists artists (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid null unique references profiles on delete set null,
  slug text unique not null,
  stage_name text not null,
  bio text,
  genres text[] not null default '{}',
  city text,
  county text,
  country text not null default 'RO',
  debut_year int,
  source text not null check (source in ('radar','demo','self')),
  claim_status text not null default 'unclaimed' check (claim_status in ('unclaimed','claimed')),
  links jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists songs (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists on delete cascade,
  title text not null,
  release_date date not null,
  streams bigint not null default 0,
  url text
);

create table if not exists artist_stats (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists on delete cascade,
  recorded_at date not null,
  monthly_listeners int not null,
  total_streams bigint not null,
  instagram_followers int not null default 0,
  tiktok_followers int not null default 0,
  youtube_subscribers int not null default 0,
  engagement_rate numeric(5,2) not null default 0
);

create table if not exists appearances (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists on delete cascade,
  event_name text not null,
  event_type text not null check (event_type in ('zilele_orasului','corporate','privat','club','festival')),
  city text not null,
  county text not null,
  lat double precision not null,
  lng double precision not null,
  date date not null,
  source_url text not null,
  source_name text
);

create table if not exists labels (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid null unique references profiles on delete set null,
  slug text unique not null,
  name text not null,
  description text,
  genres text[] not null default '{}',
  target_tiers int[] not null default '{}',
  city text,
  website text,
  is_real boolean not null default false
);

create table if not exists label_roster (
  id uuid primary key default gen_random_uuid(),
  label_id uuid not null references labels on delete cascade,
  artist_name text not null,
  artist_id uuid null references artists on delete set null
);

create table if not exists organizers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid null unique references profiles on delete set null,
  name text not null,
  org_type text not null check (org_type in ('zilele_orasului','corporate','privat','club','festival')),
  city text not null,
  county text not null,
  description text
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references organizers on delete cascade,
  title text not null,
  description text,
  event_type text not null check (event_type in ('zilele_orasului','corporate','privat','club','festival')),
  date date not null,
  city text not null,
  county text not null,
  address text,
  lat double precision not null,
  lng double precision not null,
  genres text[] not null default '{}',
  budget_total_eur int not null,
  artists_needed int not null default 1 check (artists_needed > 0),
  audience text,
  requirements text,
  application_deadline date,
  status text not null default 'open' check (status in ('open','closed'))
);

create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  label_id uuid not null references labels on delete cascade,
  title text not null,
  description text,
  genres text[] not null default '{}',
  requirements text,
  budget_min_eur int,
  budget_max_eur int,
  deadline date,
  status text not null default 'open' check (status in ('open','closed'))
);

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists on delete cascade,
  event_id uuid null references events on delete cascade,
  campaign_id uuid null references campaigns on delete cascade,
  message text,
  proposed_fee_eur int,
  status text not null default 'pending' check (status in ('pending','shortlisted','negotiation','accepted','rejected')),
  created_at timestamptz not null default now(),
  check ((event_id is null) <> (campaign_id is null)),
  unique (artist_id, event_id),
  unique (artist_id, campaign_id)
);

create table if not exists threads (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists on delete cascade,
  counterpart_profile_id uuid not null references profiles on delete cascade,
  event_id uuid null references events on delete set null,
  campaign_id uuid null references campaigns on delete set null,
  subject text not null,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references threads on delete cascade,
  sender_profile_id uuid not null references profiles on delete cascade,
  body text not null,
  offer_fee_eur int null,
  ai_assisted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists artist_voice (
  artist_id uuid primary key references artists on delete cascade,
  tone text not null check (tone in ('prietenos','profesionist','amuzant')),
  sample_messages text[] not null default '{}',
  signature text,
  updated_at timestamptz not null default now()
);

create table if not exists ai_cache (
  key text primary key,
  kind text not null,
  output jsonb not null,
  model text,
  created_at timestamptz not null default now()
);

create index if not exists appearances_artist_idx on appearances (artist_id);
create index if not exists appearances_date_idx on appearances (date);
create index if not exists events_status_date_idx on events (status, date);
create index if not exists messages_thread_idx on messages (thread_id, created_at);
create index if not exists artist_stats_artist_idx on artist_stats (artist_id, recorded_at);
