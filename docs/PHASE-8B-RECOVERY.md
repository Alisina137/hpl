# Phase 8B — Database security, backups and recovery

## Live findings (2026-12-06)
Neon hpl-review, PostgreSQL 18, Free, main schema version 10; six-hour history retention, no snapshots/schedule, no IP allowlist, main unprotected. fieldops_owner is the only listed role and has CREATEROLE, CREATEDB, BYPASSRLS and neon_superuser membership. Project-permission listing returned 404; collaborator permissions not verified. No credentials retrieved. Render database URL role not independently inspected.
- Retained backup-before-migration-010-2026-12-06.
- Created phase-8b-recovery-check-2026-12-06 (br-misty-base-bdf2c0zt), parent main, LSN 0/1F72A80. Default compute settings required because custom suspend interval was rejected by plan. Main and clone had schema 10, users 4, records 5, audit 19, attachments 0, and zero orphan assignments/attachments/sessions. Suspended only clone compute ep-solitary-sound-bdtg5b0e. No primary writes or credential changes. Branch clone/read verification, not PITR or full application recovery.
- 21 unexpired sessions observed on main; review via account UI, no mass revocation. Clone contains original credentials and session hashes: never expose it via a public test API without clearing sessions and disabling push first. Keep branch access restricted; review retention and remove only with explicit operator approval.

## Maintenance safeguards
Migration ledger must be contiguous and known, direct URL only, no rerun of already applied files, pending changes require HPL_MIGRATION_APPROVED=yes after verified backup. Existing untracked tables refuse automatic initialization. Read-only audit emits aggregates and role flags. Encrypted custom-format Neon logical dump uses PostgreSQL 18 client binaries, verified TLS, 64 MiB compressed dump limit, excludes session/device data, no plaintext dump on disk, refuses existing destination, authenticates with existing scrypt/AES-GCM format. pg_restore --list verifies readable archive catalog, not full restore. No database migration needed for Phase 8B.
 
## Independent backup (operator PowerShell)
Install official PostgreSQL 18 command-line tools and add bin to PATH. Use the **direct** owner connection from Neon; do not commit or paste it in chat. Store backup in a private directory outside repo, copy encrypted backup off-device and retain passphrase separately. Use a unique 20+ character passphrase. 
```powershell
cd D:\projects\hpl
git pull --ff-only origin main
pg_dump --version
pg_restore --version
$secret = Read-Host "Direct Neon DATABASE_URL" -AsSecureString
$env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $secret).Password
$pass = Read-Host "Backup passphrase (20+ characters)" -AsSecureString
$env:FIELDOPS_BACKUP_PASSPHRASE = [System.Net.NetworkCredential]::new("", $pass).Password
New-Item -ItemType Directory -Force "$HOME\HPL-Backups" | Out-Null
$file = "$HOME\HPL-Backups\hpl-$(Get-Date -Format yyyyMMdd-HHmmss).fieldops"
try {
 npm run db:audit
 if ($LASTEXITCODE -ne 0) { throw "Audit failed" }
 npm run db:backup-postgres -- "$file"
 if ($LASTEXITCODE -ne 0) { throw "Backup failed" }
 npm run db:verify-postgres-backup -- "$file"
 if ($LASTEXITCODE -ne 0) { throw "Verification failed" }
} finally {
 Remove-Item Env:DATABASE_URL,Env:FIELDOPS_BACKUP_PASSPHRASE -ErrorAction SilentlyContinue
 Remove-Variable secret,pass -ErrorAction SilentlyContinue
}
```

## Least-privilege rollout (not applied)
Create a separate SQL login without neon_superuser, role creation, database creation or BYPASSRLS. Grant CONNECT on hpl-review, USAGE on public, SELECT on schema_migrations, necessary table DML and sequence usage only. Audit exact query requirements; audit table should be INSERT/SELECT only, not UPDATE/DELETE; do not grant schema CREATE or ownership. Review PUBLIC grants and default privileges separately. Rehearse on isolated branch with a fresh application credential, no real push or data exports; verify all routes and denied DDL. Store restricted URL in Render only after successful tests and approval; retain owner direct connection only for maintenance. Do not reset or remove current owner. Do not run blanket REVOKE on live database. No role or networking settings changed in this phase.

## Recovery runbook
1. Confirm incident and recovery point. Stop app writes and push worker before any eventual cutover.
2. Branch from the chosen restore point or restore an independently encrypted archive into a new isolated empty database with a separately reviewed restore procedure. Never overwrite main directly; validate backup decryption, contents, schema, counts, constraints and application routes. Use original compatible app version.
3. On isolated restored DB, invalidate sessions and push registrations before enabling API. Review access changes since backup (reactivated users and old passwords), reset affected credentials, disable push and verify role grants.
4. Obtain operator approval for cutover, preserve previous main, configure Render URL and test health, all roles, records, attachments and audit. Roll back by restoring prior URL only if no conflicting writes occurred. No cutover here.
5. Target pilot recovery point objective 24h for independent daily backups, recovery time objective 2h (targets, not measured). Current PITR history is only 6h; set longer retention/automatic snapshots after checking plan and costs. Keep at least one encrypted off-device copy; verify each backup, periodically rehearse full recovery. Branches share the same Neon project and are not independent backups.

## Pending
Off-device encrypted dump, automated snapshot schedule, restricted role cutover, longer retention, main protection and full restore drill are not verified/applied. Plan limitations and service account access need review before paid changes; no upgrade authorized. Prior 8A CI had 88/89 passing, outdated production-SQLite test corrected to assert refusal and no file creation.

## Windows backup troubleshooting
The backup subprocess now uses a temporary PEM containing Node's bundled public CA roots for libpq `verify-full` verification, removed immediately after pg_dump. It does not weaken TLS, write plaintext dumps to disk, or reveal raw subprocess errors. On failure, the script reports a safe category. Check the category and correct connectivity/certificates rather than disabling SSL verification. Local Windows backup success still requires operator confirmation.
