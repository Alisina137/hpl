# Phase 8C — Server performance and hosting

## Baseline, 2026-12-06
Render hpl-review: single free instance, Ohio; Neon AWS us-east-2, same region. Render auto-deploy main, npm install, npm run dev:api, /api/health. Available 10-minute samples: CPU 0.00035–0.00053 cores (sparse), memory 82,526,210–118,308,860 bytes (about 79–113 MiB). No HTTP count/latency metric samples returned. Neon pg_stat_activity: 2 connections, 1 active including audit. No capacity or latency benchmark can be inferred from these samples. Free service cold starts and availability remain hosting constraints; no plan, region, credentials or billing changed. No artificial keepalive.

## Changes
- Common mobile and dashboard record queues (all, assigned, unassigned, outstanding, finished, in progress) use SQL predicates, COUNT and LIMIT/OFFSET instead of loading all scoped rows into Node. Same assignment/department/archive rules, status classification, order, pagination and API contract; no native update. Search, field values, date and attention/deadline queues retain JS fallback to preserve normalization/classification. No new indexes or migration needed.
- Reuse Kabul date formatter, move account-create/reset bcrypt work outside transaction/advisory lock. Revalidate session, permissions, version and account eligibility under existing lock before writes. bcryptjs async remains CPU-bound; no claim of parallel CPU execution.
- Correct Phase 8B migration guard for brand-new empty PostgreSQL databases used in CI: initialization permitted only with no ledger and no user relations in public. Existing ledgers with pending changes still require verified backup and explicit approval; untracked relations rejected. Existing schema 10 untouched.
- Unit and fixture tests compare SQL queues against JS classification for every module/status/assignment, including unknown legacy status and employee scope. Existing 5,000-record local fixture extends mobile queue tests.

## Operator checks
Pull main, npm test, npm run test:postgres (emulator), npm run test:performance (local fixture; not live load), check CI real PostgreSQL acceptance. Render health: Invoke-RestMethod https://hpl-review.onrender.com/api/health. Existing 1.4.1 client compatible. No EAS, migration or new dependencies. Do not run live load tests or wake service repeatedly to avoid free-tier limits.
 
## Remaining performance work
Measure real warm/cold mobile startup and authenticated latency under realistic load with test accounts. Review Render free cold starts, memory and compute budget before paid upgrade. Search/deadline scans, notification feed/push worker and global mutation lock require further realistic volume tests. Pool size unchanged at 5; no evidence of saturation. Production readiness, monitoring, least-privilege database role and full recovery drill remain open. User verified local encrypted backup Dec 6 (27,327 bytes) and archive catalog; not a full restore.
