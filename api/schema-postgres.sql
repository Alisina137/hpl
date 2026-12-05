-- One migration owner must run this file before starting a PostgreSQL-backed API.
BEGIN;
CREATE TABLE IF NOT EXISTS schema_migrations(
  version INTEGER PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS users(
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','manager','employee')),
  module TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  locale TEXT NOT NULL DEFAULT 'en' CHECK(locale IN ('en','fa','ps')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(LOWER(email));
CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS records(
  id BIGSERIAL PRIMARY KEY,
  module TEXT NOT NULL,
  external_key TEXT NOT NULL,
  name TEXT NOT NULL,
  payload TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL,
  assigned_to BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(module,external_key)
);
CREATE INDEX IF NOT EXISTS records_lookup ON records(module,status,name);
CREATE TABLE IF NOT EXISTS imports(
  id BIGSERIAL PRIMARY KEY,
  module TEXT NOT NULL,
  actor_id BIGINT NOT NULL REFERENCES users(id),
  inserted INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  rejected INTEGER NOT NULL,
  errors TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS audit(
  id BIGSERIAL PRIMARY KEY,
  module TEXT NOT NULL,
  record_id BIGINT,
  actor_id BIGINT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO schema_migrations(version) VALUES (1) ON CONFLICT (version) DO NOTHING;
COMMIT;
