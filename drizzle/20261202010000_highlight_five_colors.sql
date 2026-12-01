alter table prayer_app.scripture_highlights drop constraint scripture_highlights_color_check;
alter table prayer_app.scripture_highlights add constraint scripture_highlights_color_check check(color in ('yellow','green','blue','pink','purple'));
alter table prayer_app.bible_reading_highlights drop constraint bible_reading_highlights_color_check;
alter table prayer_app.bible_reading_highlights add constraint bible_reading_highlights_color_check check(color in ('yellow','green','blue','pink','purple'));
comment on constraint scripture_highlights_color_check on prayer_app.scripture_highlights is 'samduk45:highlight-five-colors:20261202';
comment on constraint bible_reading_highlights_color_check on prayer_app.bible_reading_highlights is 'samduk45:highlight-five-colors:20261202';
