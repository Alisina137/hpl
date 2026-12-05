CREATE INDEX IF NOT EXISTS records_module_recent ON records(module,updated_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS records_active_recent ON records(module,updated_at DESC,id DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS records_active_assignee_recent ON records(module,assigned_to,updated_at DESC,id DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS records_active_status_recent ON records(module,status,updated_at DESC,id DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS sessions_user_expiry ON sessions(user_id,expires_at);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
INSERT INTO schema_migrations(version) VALUES (8) ON CONFLICT (version) DO NOTHING;
