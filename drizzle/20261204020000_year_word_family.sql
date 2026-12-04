alter table prayer_app.year_word_cards
 add column relation text not null default 'self' check(relation in ('self','wife','husband','son','daughter','parent','sibling','family','friend','other')),
 add column person_name text not null default '' check(length(person_name)<=80),
 alter column photo_data drop not null,
 alter column photo_hash drop not null;
alter table prayer_app.year_word_cards add constraint year_word_photo_pair check ((photo_data is null)=(photo_hash is null));
comment on column prayer_app.year_word_cards.relation is 'samduk45:year-word-family:20261204';
