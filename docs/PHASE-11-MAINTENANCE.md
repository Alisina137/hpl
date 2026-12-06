# HPL Phase 11 — Continuous improvement

Baseline 2026-12-06: Phase 10 CI95 passed; Render live review service; Neon schema 11, 4 users, 5 records, 19 audit events, no attachments, no expired sessions, one push registration, four notification reads, zero unresolved feedback, pilot planning. This is a targeted repository and deployment audit, not a full penetration test or production load certification. Prior preview OTA 1.4.1 reported for Phase 9; Phase 10 OTA receipt not confirmed.

## 11A — Bug management and monitoring
- Profile > Maintenance provides the localized read-only view of maintenance counters. GET /api/admin/maintenance requires authenticated admin and current non-temporary session. Read-only counts: expired sessions, obsolete onboarding versions, unresolved feedback, referential integrity, schema status (real PG only), aggregate push outcomes. No data cleanup or credentials exposed. Existing /api/admin/diagnostics and /api/admin/release-readiness preserved. Organization requests now categorized in monitoring.
- Push receipt errors and missing expired receipts counted; unregistered devices counted separately; failure rotation moves failed registrations behind unchecked devices without replaying uncertain sends. Expo accepted tickets are not device delivery. Counters reset on restart, no external alert delivery guaranteed.
- Daily operator: review health, diagnostics, maintenance counts, Render logs, Neon limits, pilot feedback. Record revision, UTC time, request ID, affected role/category and severity, no secrets. Critical/high security or data integrity issues block release. Use GitHub issue tracker privately/with sanitized text; reproduce with fixtures, fix in reviewed commits, test and confirm reporter acceptance. No automatic issue creation or live deletions.

## 11B — Performance
- Organization readiness reads only active manager/employee accounts in allowed scope; joins checks to current account version; manager counts only their department's active records. Avoid reading obsolete checks and unrelated departments. No schema change or claim of measured speedup; evaluate query plans and real device warm/cold latency with authorized fixtures. Existing queue SQL pagination retained.
- Maintain free-plan limits; upgrade only with approval. Investigate repeated 5xx, pool timeouts, slow categories, memory and storage growth before tuning. Do not generate continuous keepalive traffic.

## 11C — Feature maintenance
- Pilot form retains unsaved organization settings across checklist/feedback refreshes. If version changes externally, block save until explicit discard/reload. Same pilot access rules. HTTP error-body abort stays a timeout instead of generic status error.
- Physical acceptance remains mandatory (three roles, five departments, languages/RTL, Android safe area, attachments, CSV, offline, push, onboarding and release panel). Do not mark pilot complete without real staff. Feedback corrections require actual feedback and separate verification.

## 11D — Security and dependency maintenance
- npm run maintenance:dependencies scans root and mobile lockfiles using npm advisory service, prints aggregate counts; fails if unavailable or high/critical findings. Scheduled GitHub Actions weekly Monday 04:17 UTC, relevant lockfile/audit-script pushes and manual dispatch, read-only repository permissions, no install, upgrade, deployment or secret required. Scheduling depends on GitHub repository/workflow permissions and Actions availability. Review all severities; no claim of zero vulnerabilities without scan results. Do not run npm audit fix --force. Update one compatible group at a time, review lockfile and native release policy, test root/mobile/real PG/browser, obtain explicit approval for native rebuild or dependency baseline changes.
- Review runtime role grants, credentials, backup/restore, retention and malware scanning, audit access and persistent alerting regularly. No automatic deletion of expired sessions or obsolete checks (existing login session cleanup retained), no live role or billing changes. Keep encrypted independent backups and perform restore drill. Production acceptance gates in Phase 10 still apply.

## Commands
git pull --ff-only origin main
npm test
npm run test:postgres
npm run release:smoke
npm run maintenance:dependencies
cd mobile
npm run release:check
Set HPL_INSTALLED_RUNTIME=1.4.1 only if verified on device, publish compatible preview OTA after CI success. No migration or new APK required. If advisory scan fails, review before production; never bypass to certify release.
