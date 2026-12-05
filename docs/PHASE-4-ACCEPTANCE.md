# Phase 4 acceptance — A05/A06

Use only fictitious test accounts and records. CI runs isolated SQLite, pg-mem and disposable PostgreSQL 16 services. The hosted Neon database must never be used for test fixtures.

| Requirement | Automated evidence |
|---|---|
| A05 manager creates own employee only | Forbidden role, workspace, duplicate and employee mutation tests |
| A05 first sign-in | Temporary password gate, correct workspace, revoked old credentials |
| A05 deactivate employee | Release active assignments, preserve archived assignee, invalidate sessions, deny stale writes |
| A05 concurrent changes | Assignment/deactivation race, stale account versions, two administrators racing to deactivate one another |
| A06 structured audit | Prior regression suite covers record/import/export/account actions; final suite verifies actor snapshots, privacy, pagination, actor/date filters and unavailable mutation endpoints |
| A06 employee history | Assigned-only, actor name/ID redaction, confidential note omission and revoked session denial |

## Manual local acceptance

1. Pull main and run npm run dev:web. Use localhost; Netlify stays stopped.
2. Sign in as administrator. Create a fictitious manager and employee, verify the confidential DHL handover PDFs and first-login password change. Do not share real credentials.
3. Sign in as manager, create and assign a fictitious record. Open the employee Android app, change status and confirm the manager sees the event in Activity and History.
4. Deactivate the employee while their app is open. Verify a new request fails, active records are unassigned and archived records retain history. Reactivate and verify no automatic reassignment.
5. Test Activity filters and record links; check unauthorized account and other-department access. Verify profile settings and other-session revocation.
6. Verify the latest Android bundle via compatible EAS Update or new preview APK as needed. Do not publish to Play Store or Netlify without owner approval.

## Closure

Implementation plus passing CI is not a substitute for local browser/device acceptance. Remaining P5 work: complete localization, responsive/accessibility verification, deployment and backup readiness, final release acceptance. Audit history is application-append-only, not a tamper-proof regulatory log. Legacy events cannot supply facts that were never recorded.
