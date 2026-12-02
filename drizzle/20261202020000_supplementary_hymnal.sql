begin;
create table prayer_app.supplementary_hymnal_uploads (
 id uuid primary key, author_user_id uuid not null references prayer_app.users(id),
 byte_size integer not null check(byte_size between 5 and 26214400),
 created_at timestamptz not null default now(), published_at timestamptz
);
create table prayer_app.supplementary_hymnal_chunks (
 upload_id uuid not null references prayer_app.supplementary_hymnal_uploads(id) on delete cascade,
 part integer not null check(part between 0 and 12),
 data bytea not null check(octet_length(data) between 1 and 2097152),
 primary key(upload_id,part)
);
alter table prayer_app.supplementary_hymnal_uploads enable row level security;
alter table prayer_app.supplementary_hymnal_chunks enable row level security;
create policy deny_non_backend_access on prayer_app.supplementary_hymnal_uploads as restrictive for all to public using(false) with check(false);
create policy deny_non_backend_access on prayer_app.supplementary_hymnal_chunks as restrictive for all to public using(false) with check(false);
revoke all on prayer_app.supplementary_hymnal_uploads,prayer_app.supplementary_hymnal_chunks from public,anon,authenticated;
commit;
