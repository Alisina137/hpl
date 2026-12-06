# Phase 8A — Authentication and security audit

## Implemented
- Existing bearer tokens: cryptographically random 32-byte values, SHA-256 hashes at rest, seven-day expiry, session revocation on access changes/password resets, first-login password change enforcement; preserved existing clients.
- Existing server-side role and workspace checks, optimistic version checks and transactional session revalidation on protected writes.
- Reject credentials above bcrypt's 72 UTF-8 byte boundary on login/current-password verification, creation and bootstrap. Existing passwords longer than 72 bytes (if any were created by old bootstrap or external tooling) require an authorized password reset; never truncate client input silently.
- Preserve 8 login attempts per IP/email and 120 per IP per 15 minutes; add 30 per normalized email across addresses per window. Password change limit is 10 attempts per user across addresses. Successful operations clear credential buckets, not IP bucket. Bounded in-memory limits remain per process, reset on restart; shared durable limits and MFA are future production controls. Account-wide limits can temporarily delay legitimate logins after targeted abuse.
- CORS allows DELETE for attachment removal while preserving exact origin allowlist, no-store, nosniff, frame denial. Native clients need no browser Origin header. CORS is not authorization.
- Production fails closed if PostgreSQL URL missing, invalid or emulator; demo seeding explicitly forbidden. Bootstrap validates email and password length, serializes initial administrator creation with existing advisory lock.
- Tests cover byte-boundary aliases, multibyte passwords, address-changing attempts, cooldown, production fail-closed behavior and real HTTP session logout. No schema or mobile native changes.

## Deployment configuration
Current Render keys inspected without reading secret values: DATABASE_URL, NODE_ENV, SEED_DEMO, NODE_VERSION, HPL_PUSH_ENABLED, HPL_EXPO_ACCESS_TOKEN. Verify NODE_ENV=production, SEED_DEMO=false and correct DATABASE_URL in Render privately. Do not print secrets. Confirm actual proxy chain before changing TRUST_PROXY_HOPS (0 by default, only 0 or 1 accepted); trusting unverified forwarded headers risks rate-limit bypass. Review exact FIELDOPS_ALLOWED_ORIGINS before narrowing production origins; existing review web/local development behavior retained. No environment keys modified.
 
## Remaining gates
- Rotate any known shared/demo credentials in review before real employee rollout; no live credential reset attempted here.
- MFA for privileged accounts, shared rate limits for multiple replicas, stronger password policy and session-token rotation require deliberate client compatibility design. Seven-day expiry and current-token retention on personal password change are unchanged.
- Complete Phase 7H Android acceptance; test forced password change, invalid password, logout, revoke other sessions, unauthorized workspace requests, attachment DELETE and account deactivation using temporary accounts. Do not brute-force the live service.
- Phase 8B: inspect database role grants, backup/restore drills and recovery objectives; Phase 8C–8E cover performance, storage/privacy and monitoring.
- This is a code/configuration audit with regression tests, not an independent penetration test or production security certification.
