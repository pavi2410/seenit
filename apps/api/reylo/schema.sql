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
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table "session" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);

create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null);

create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");

create table devices (
  token text primary key,
  user_id text not null references "user"(id) on delete cascade
);
create index devices_user_idx on devices(user_id);
create table pending_push (
  user_id text not null,
  event_key text not null,
  attempts integer not null default 0,
  primary key(user_id,event_key),
  foreign key(user_id,event_key) references alerts(user_id,event_key) on delete cascade
);
