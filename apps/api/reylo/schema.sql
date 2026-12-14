create table profiles (
  user_id text primary key,
  settings jsonb not null,
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);
create table releases (
  title_id text not null,
  country text not null,
  snapshot jsonb not null,
  checked_at timestamptz not null default now(),
  primary key (title_id,country)
);
create table alerts (
  user_id text not null references profiles(user_id) on delete cascade,
  message text not null,
  event_key text not null,
  created_at timestamptz default now(),
  primary key(user_id,event_key)
);
