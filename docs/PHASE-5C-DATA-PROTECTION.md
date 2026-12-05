# Phase 5C2 — Performance, retention and recovery

## Performance
Run npm run test:performance. Uses a temporary SQLite database only, explicitly ignores DATABASE_URL, seeds 5,000 fictitious records across all five modules, checks indexed query plan, times 100 indexed and baseline queries, and measures 35 authenticated 20-row HTTP requests after warm-up. Maximum target <1 second on this local fixture. Does not claim production throughput, WAN latency, or high concurrency. PostgreSQL schema 8 adds six indexes; real PostgreSQL regression uses an isolated CI service. pg-mem is behavioral emulation, not a query planner benchmark.

## Report policy
Production defaults to FIELDOPS_REPORT_RETENTION_DAYS=30 (0 disables expiry; development default 0). After expiry, report downloads return 410 and history/replay retain job metadata and counts without detailed rows or errors. The stored rows remain physically present; this is an access restriction, not a deletion or privacy-erasure guarantee. Changing retention can make old details accessible again. Retain idempotency metadata to prevent duplicate ingestion. Any eventual destructive retention cleanup, including backup retention, must be separately approved under employer policy. Never delete audit history as part of report retention. Expired authentication sessions alone are removed in batches of up to 200 on successful login.

## Local encrypted backup and restore
The SQLite-only CLI uses the SQLite online backup API (consistent snapshot including committed WAL), scrypt key derivation and AES-256-GCM authenticated encryption. Limit 64 MiB. Plaintext temporary files are removed on normal completion; interruption or crash can leave temporary plaintext. Use an encrypted local disk, restrictive directory permissions, and a separately stored strong passphrase. Never commit credentials or dumps. Set FIELDOPS_BACKUP_PASSPHRASE in a secure environment without putting it in shell history. Unset DATABASE_URL for the local CLI.
- npm run db:backup-local -- api/data/fieldops.sqlite backups/fieldops-date.fieldops
- npm run db:restore-local -- backups/fieldops-date.fieldops backups/restore-check.sqlite
Create the backups directory first and use unique filenames. Restore refuses to overwrite existing files, verifies integrity and required tables, invalidates restored sessions, and leaves source unchanged. Do not switch the running API to a restored database without an approved recovery procedure. CI runs a fictitious-data encryption/tamper/restore test.

## Hosted PostgreSQL / Neon
Read-only configuration inspection during Phase 5C2 reported history retention 21,600 seconds (6 hours). This is not a daily independent backup. Schema migration 008 was applied transactionally to the existing review database; six indexes confirmed and counts unchanged (3 users, 3 records, 1 import, 11 audit events at inspection). No live data was copied into fixtures.
Before real operational use:
1. Confirm plan, recovery history window and provider encryption documentation/settings. Select an independently encrypted backup destination with restricted access and appropriate retention.
2. Configure a daily job outside this repository using supported Neon snapshot/backup or PostgreSQL pg_dump over TLS (direct connection, matching/newer PostgreSQL client version). Encrypt backup before persistent storage, keep keys separate, check success and alert on failure. Avoid printing connection strings.
3. Restore into a NEW isolated branch/database using snapshot restore without finalizing, or pg_restore to an empty isolated database. Never replace the live branch for a drill. Verify schema version, table counts, foreign keys, representative records and import idempotency; invalidate all restored sessions before any app connection. Confirm access controls and delete test copies only with approval.
4. Record backup timestamp, restore timestamp, recovery time, recovered data point, outcome and responsible reviewer. Repeat periodically. A six-hour history window alone does not establish the recovery objectives or independent daily backups.
5. Obtain explicit authorization for production cutover, retention deletion, backup resources/costs and daily schedule. Do not deploy Netlify or publish Android as part of this phase.

Current limitation: no hosted daily backup job or actual hosted restore drill has been performed; backup encryption at the hosting provider has not been independently verified. Local fixture drill and automated benchmark verification tracked in CI.
