ALTER TABLE prayer_app.notices ADD COLUMN IF NOT EXISTS deadline date;
ALTER TABLE prayer_app.notices ADD COLUMN IF NOT EXISTS completed_manually boolean NOT NULL DEFAULT false;
