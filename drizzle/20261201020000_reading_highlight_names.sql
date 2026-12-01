create table prayer_app.bible_reading_highlights(
 user_id uuid not null references prayer_app.users(id) on delete cascade,
 reading_date date not null,
 book integer not null check(book between 1 and 66),
 chapter integer not null check(chapter between 1 and 150),
 verse integer not null check(verse between 1 and 176),
 color text not null check(color in ('yellow','green','pink')),
 updated_at timestamptz not null default now(),
 primary key(user_id,reading_date,book,chapter,verse)
);
create index bible_reading_highlights_date_verse_idx on prayer_app.bible_reading_highlights(reading_date,book,chapter,verse);
alter table prayer_app.bible_reading_highlights enable row level security;
revoke all on prayer_app.bible_reading_highlights from public,anon,authenticated;
create policy deny_non_backend_access on prayer_app.bible_reading_highlights as restrictive for all to public using(false) with check(false);
comment on table prayer_app.bible_reading_highlights is 'samduk45:reading-highlight-names:20261201';
