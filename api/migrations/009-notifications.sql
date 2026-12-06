CREATE TABLE IF NOT EXISTS notification_reads(user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,notice_key TEXT NOT NULL,read_at BIGINT NOT NULL,PRIMARY KEY(user_id,notice_key));
CREATE INDEX IF NOT EXISTS notification_reads_age ON notification_reads(read_at);
CREATE TABLE IF NOT EXISTS mobile_push_devices(push_token TEXT PRIMARY KEY,session_hash TEXT NOT NULL UNIQUE REFERENCES sessions(token_hash) ON DELETE CASCADE,seen_keys TEXT NOT NULL,checked_at BIGINT NOT NULL DEFAULT 0,ticket_id TEXT,ticket_at BIGINT);
CREATE INDEX IF NOT EXISTS mobile_push_check ON mobile_push_devices(checked_at);
INSERT INTO schema_migrations(version) VALUES (9) ON CONFLICT (version) DO NOTHING;
