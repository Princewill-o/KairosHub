-- One save per player, so the website and the app show the same progress.
CREATE TABLE IF NOT EXISTS kairos_saves (
 owner_id TEXT PRIMARY KEY, family_id TEXT NOT NULL REFERENCES family_accounts(id) ON DELETE CASCADE,
 rev INTEGER NOT NULL, data TEXT NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS kairos_saves_family ON kairos_saves(family_id);
