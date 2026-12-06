create table if not exists prayer_app.pastoral_comments(
 id uuid primary key,
 seq integer generated always as identity unique,
 report_id uuid not null references prayer_app.pastoral_reports(id) on delete cascade,
 author_user_id uuid references prayer_app.users(id) on delete set null,
 author_is_pastor boolean not null,
 body text not null check(char_length(btrim(body)) between 1 and 10000),
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index if not exists pastoral_comments_report_seq_idx on prayer_app.pastoral_comments(report_id,seq desc);
create index if not exists pastoral_comments_unread_idx on prayer_app.pastoral_comments(report_id,seq) where author_is_pastor and read_at is null;
alter table prayer_app.pastoral_comments enable row level security;
do $$ begin
 if not exists(select 1 from pg_policies where schemaname='prayer_app' and tablename='pastoral_comments' and policyname='deny_non_backend_access') then
  create policy deny_non_backend_access on prayer_app.pastoral_comments as restrictive for all to public using(false) with check(false);
 end if;
end $$;
revoke all on prayer_app.pastoral_comments from public,anon,authenticated;
revoke all on sequence prayer_app.pastoral_comments_seq_seq from public,anon,authenticated;
