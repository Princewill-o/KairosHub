-- One save per player, so the website and the app show the same progress.
CREATE TABLE IF NOT EXISTS kairos_games.kairos_saves (
 owner_id TEXT PRIMARY KEY, family_id TEXT NOT NULL REFERENCES kairos_games.family_accounts(id) ON DELETE CASCADE,
 rev INTEGER NOT NULL, data TEXT NOT NULL CHECK (length(data) <= 900000), updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS kairos_saves_family ON kairos_games.kairos_saves(family_id);
ALTER TABLE kairos_games.kairos_saves ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON kairos_games.kairos_saves FROM PUBLIC, anon, authenticated;
