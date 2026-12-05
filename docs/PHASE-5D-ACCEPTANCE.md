# Phase 5D — Release readiness and acceptance

## Evidence baseline
At commit a2ac8c170d999524f338ba6d2dd6775382ee96ac, GitHub Actions run 47555232520 completed successfully (API/web tests and build, pg-mem, real PostgreSQL A04/A05/A06, Android bundle and Chromium accessibility). Phase 5C2 benchmark: 5,000 isolated SQLite records, 35 measured HTTP list requests, median 2.12 ms, p95 3.21 ms, max 3.57 ms in run 47555071068. Not a production throughput claim. Local encrypted backup drill passed.

| Gate | Automated evidence | Manual acceptance |
|---|---|---|
| A01 / A01b | server.test, scoped login, password change, record assignment and update | Actual web/mobile handoff |
| A02 / A03 | Five-module server lifecycle and concurrency regressions | All domain screens and role journeys |
| A04 | phase3-acceptance, real PostgreSQL and CSV fixture tests | CSV preview/report/export in browser |
| A05 / A06 | phase4-acceptance, real PostgreSQL, audit/privacy | Account PDF visual, team and history |
| A07 | localization, browser accessibility, release browser journey | Complete three-language routes, linguistic/keyboard/screen-reader and PDF review |
| A08 | Android bundle, same API role and transport regression | Real Android login → assigned work → update → manager review; offline/retry and Back |
| Operations | local backup/restore test, schema 8 verified | Hosted daily backup, recovery drill, proxy/encryption review |

A passing bundle is not an Android device test. Mocked browser checks do not prove real backend behavior. Run the release browser test for actual local API integration; full manual acceptance is still required. See PHASE-5A-ACCEPTANCE.md and PHASE-5B-ACCEPTANCE.md.

## Final checklist (owner sign-off)
- [ ] Clone into clean folder; npm ci and npm run demo:local. Confirm no hosted database use.
- [ ] Run all tests; review current commit's CI, not just earlier results.
- [ ] Admin/manager/employee across five departments; permissions and empty/error/loaded states; no incorrect transitions.
- [ ] Import sample for each department; inspect duplicate/rejected rows, repeat, export, archive/restore.
- [ ] English/Dari/Pashto across active routes; mixed identifiers, phone/email, Solar Hijri dates; keyboard and screen-reader.
- [ ] Generate fictitious handover PDFs in all languages; inspect five blue rows, white other rows, exact credentials and no clipping.
- [ ] Actual Android device/emulator: correct endpoint, login/password gate, assigned list, status and note update, manager sees change, history and language persistence.
- [ ] Disable network during read/write and restoration, verify stale indicators and drafts; reconnect, reload before retry; no duplicated writes.
- [ ] Hosted backup/recovery and proxy/TLS controls approved before real data; no production demo credentials.
- [ ] Explicit release authorization before Netlify build, EAS update or Play Store publishing.

Status: engineering release candidate, not fully accepted production release. Record failures with role, language, screen, reproduction and commit. No known manual failures are waived by CI. No physical report purge or hosted restore is authorized.
