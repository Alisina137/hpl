ALTER TABLE records ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE records ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS records_archive_lookup ON records(module,archived_at);
INSERT INTO schema_migrations(version) VALUES (3) ON CONFLICT (version) DO NOTHING;
