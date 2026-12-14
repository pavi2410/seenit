create table "user" (
  id text not null,
  name text not null,
  email text not null,
  "emailVerified" boolean not null,
  image text,
  "createdAt" timestamp with time zone default current_timestamp not null,
  "updatedAt" timestamp with time zone default current_timestamp not null,
  constraint user_pkey primary key (id),
  constraint user_email_key unique (email)
);
create table account (
  id text not null,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp with time zone,
  "refreshTokenExpiresAt" timestamp with time zone,
  scope text,
  password text,
  "createdAt" timestamp with time zone default current_timestamp not null,
  "updatedAt" timestamp with time zone not null,
  constraint account_pkey primary key (id)
);
create table session (
  id text not null,
  "expiresAt" timestamp with time zone not null,
  token text not null,
  "createdAt" timestamp with time zone default current_timestamp not null,
  "updatedAt" timestamp with time zone not null,
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null,
  constraint session_pkey primary key (id),
  constraint session_token_key unique (token)
);
create table verification (
  id text not null,
  identifier text not null,
  value text not null,
  "expiresAt" timestamp with time zone not null,
  "createdAt" timestamp with time zone default current_timestamp not null,
  "updatedAt" timestamp with time zone default current_timestamp not null,
  constraint verification_pkey primary key (id)
);
alter table account add constraint "account_userId_fkey" foreign key ("userId") references "user"(id) on delete cascade;
alter table session add constraint "session_userId_fkey" foreign key ("userId") references "user"(id) on delete cascade;
create index "account_userId_idx" on "account" ("userId");
create index "session_userId_idx" on "session" ("userId");
create index "verification_identifier_idx" on "verification" ("identifier");
