CREATE TABLE IF NOT EXISTS organization_setup (
 id INTEGER PRIMARY KEY CHECK(id=1), name TEXT NOT NULL, pilot_departments TEXT NOT NULL,
 pilot_stage TEXT NOT NULL CHECK(pilot_stage IN ('planning','pilot','review','closed')),
 version INTEGER NOT NULL DEFAULT 1, updated_by BIGINT REFERENCES users(id), updated_at BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS onboarding_checks (
 user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 account_version INTEGER NOT NULL, check_key TEXT NOT NULL, completed_at BIGINT NOT NULL,
 PRIMARY KEY(user_id,account_version,check_key)
);
CREATE TABLE IF NOT EXISTS pilot_feedback (
 id TEXT PRIMARY KEY, author_id BIGINT NOT NULL REFERENCES users(id), module TEXT,
 category TEXT NOT NULL CHECK(category IN ('bug','usability','workflow','training','other')),
 message TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('open','reviewing','resolved')),
 version INTEGER NOT NULL DEFAULT 1, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL,
 reviewed_by BIGINT REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS pilot_feedback_author_recent ON pilot_feedback(author_id,created_at);
CREATE INDEX IF NOT EXISTS pilot_feedback_status_recent ON pilot_feedback(status,created_at);
INSERT INTO organization_setup(id,name,pilot_departments,pilot_stage) VALUES(1,'HPL','[]','planning') ON CONFLICT(id) DO NOTHING;
INSERT INTO schema_migrations(version) VALUES (11) ON CONFLICT (version) DO NOTHING;
