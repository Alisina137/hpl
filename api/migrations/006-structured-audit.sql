ALTER TABLE audit ADD COLUMN IF NOT EXISTS event_kind TEXT;
ALTER TABLE audit ADD COLUMN IF NOT EXISTS change_details TEXT;
CREATE INDEX IF NOT EXISTS audit_module_order ON audit(module,id);
CREATE INDEX IF NOT EXISTS audit_record_order ON audit(module,record_id,id);
CREATE INDEX IF NOT EXISTS audit_actor_order ON audit(module,actor_id,id);
INSERT INTO schema_migrations(version) VALUES (6) ON CONFLICT (version) DO NOTHING;
