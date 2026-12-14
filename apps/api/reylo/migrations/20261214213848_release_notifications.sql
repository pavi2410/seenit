create table devices (
  token text not null,
  user_id text not null,
  constraint devices_pkey primary key (token)
);
create table pending_push (
  user_id text not null,
  event_key text not null,
  attempts integer default 0 not null,
  constraint pending_push_pkey primary key (user_id, event_key)
);
alter table devices add constraint devices_user_id_fkey foreign key (user_id) references "user"(id) on delete cascade;
alter table pending_push add constraint pending_push_user_id_event_key_fkey foreign key (user_id, event_key) references alerts(user_id, event_key) on delete cascade;
create index devices_user_idx on devices(user_id);
