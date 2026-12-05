ALTER TABLE imports ADD COLUMN IF NOT EXISTS job_key TEXT;
ALTER TABLE imports ADD COLUMN IF NOT EXISTS request_hash TEXT;
ALTER TABLE imports ADD COLUMN IF NOT EXISTS unchanged INTEGER;
ALTER TABLE imports ADD COLUMN IF NOT EXISTS superseded INTEGER;
ALTER TABLE imports ADD COLUMN IF NOT EXISTS row_report TEXT;
ALTER TABLE imports ADD COLUMN IF NOT EXISTS source_name TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS imports_job_key_unique ON imports(job_key);
CREATE INDEX IF NOT EXISTS imports_module_history ON imports(module,id);
INSERT INTO schema_migrations(version) VALUES (4) ON CONFLICT (version) DO NOTHING;
