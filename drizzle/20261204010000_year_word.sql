create table prayer_app.year_word_settings (
 year integer primary key check(year between 2000 and 2100),
 theme text not null check(length(theme) between 1 and 100),
 english text not null default '' check(length(english)<=100),
 word_text text not null check(length(word_text) between 1 and 3000),
 reference text not null check(length(reference) between 1 and 100),
 version integer not null default 1 check(version>0),
 updated_at timestamptz not null default now()
);
create table prayer_app.year_word_cards (
 id uuid primary key,
 owner_user_id uuid not null references prayer_app.users(id) on delete cascade,
 year integer not null references prayer_app.year_word_settings(year),
 word_text text not null check(length(word_text) between 1 and 5000),
 reference text not null check(length(reference) between 1 and 100),
 photo_data bytea not null check(octet_length(photo_data) between 1 and 1500000),
 photo_hash text not null check(photo_hash ~ '^[a-f0-9]{64}$'),
 version integer not null default 1 check(version>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index year_word_cards_owner_year on prayer_app.year_word_cards(owner_user_id,year desc,created_at,id);
alter table prayer_app.year_word_settings enable row level security;
alter table prayer_app.year_word_cards enable row level security;
revoke all on prayer_app.year_word_settings,prayer_app.year_word_cards from public,anon,authenticated;
create policy deny_non_backend_access on prayer_app.year_word_settings as restrictive for all to public using(false) with check(false);
create policy deny_non_backend_access on prayer_app.year_word_cards as restrictive for all to public using(false) with check(false);
comment on table prayer_app.year_word_settings is 'samduk45:year-word:20261204';
comment on table prayer_app.year_word_cards is 'samduk45:year-word:20261204';
insert into prayer_app.year_word_settings(year,theme,english,word_text,reference) values
 (2026,'새 부대','new wineskin','새 포도주는 새 부대에 넣어야 할 것이니라','누가복음 5:38');
