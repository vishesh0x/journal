-- Appearance and feature switches, edited from Dashboard > Appearance.
-- Stored as one JSON object; the Worker validates every key against shared/appearance.ts
-- and the site fills in defaults for anything missing, so this column can start empty.
ALTER TABLE site_settings ADD COLUMN appearance TEXT NOT NULL DEFAULT '{}';

-- Each topic can carry an icon (a name from the icon list in the dashboard). NULL = picked automatically.
ALTER TABLE tags ADD COLUMN icon TEXT;
