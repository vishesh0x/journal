-- The home page headline and description still had the wording every new install starts with, which says nothing
-- about these posts. Only that wording is replaced: anything typed in Dashboard > Settings stays as it is.
UPDATE site_settings SET tagline = 'Learn Java by seeing what the JVM does.' WHERE tagline = 'Notes, essays and things I am figuring out.';
UPDATE site_settings SET description = 'For beginners who want the why behind the syntax, with diagrams, tables and code you can run.' WHERE description = 'A personal journal.';
