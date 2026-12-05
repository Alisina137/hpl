CREATE UNIQUE INDEX IF NOT EXISTS inventory_serial_unique
ON records ((lower(btrim((payload::jsonb)->>'serial'))))
WHERE module='inventory' AND NULLIF(btrim((payload::jsonb)->>'serial'),'') IS NOT NULL;
INSERT INTO schema_migrations(version) VALUES (2) ON CONFLICT (version) DO NOTHING;
