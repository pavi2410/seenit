create table alerts (
  user_id text not null,
  message text not null,
  event_key text not null,
  created_at timestamp with time zone default now(),
  constraint alerts_pkey primary key (user_id, event_key)
);
create table profiles (
  user_id text not null,
  settings jsonb not null,
  revision integer default 1 not null,
  updated_at timestamp with time zone default now() not null,
  constraint profiles_pkey primary key (user_id)
);
create table releases (
  title_id text not null,
  country text not null,
  snapshot jsonb not null,
  checked_at timestamp with time zone default now() not null,
  constraint releases_pkey primary key (title_id, country)
);
alter table alerts add constraint alerts_user_id_fkey foreign key (user_id) references profiles(user_id) on delete cascade;
