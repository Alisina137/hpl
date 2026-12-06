CREATE TABLE IF NOT EXISTS record_attachments(
 id TEXT PRIMARY KEY, record_id BIGINT NOT NULL REFERENCES records(id) ON DELETE CASCADE,
 uploader_id BIGINT NOT NULL REFERENCES users(id), file_name TEXT NOT NULL, mime TEXT NOT NULL,
 byte_size INTEGER NOT NULL CHECK(byte_size>0 AND byte_size<=2097152),
 digest TEXT NOT NULL, content_base64 TEXT NOT NULL, created_at BIGINT NOT NULL,
 UNIQUE(record_id,digest)
);
CREATE INDEX IF NOT EXISTS record_attachments_record ON record_attachments(record_id,created_at);
INSERT INTO schema_migrations(version) VALUES (10) ON CONFLICT (version) DO NOTHING;
