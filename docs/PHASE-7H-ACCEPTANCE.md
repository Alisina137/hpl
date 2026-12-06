# Phase 7H — Consolidated Android acceptance and release gate

Runtime: 1.4.1 / versionCode 6. EAS preview channel/environment, existing Android package and launcher branding. Phase 7A–7G automated verification was green at commit 01447fcc909acc665f7a2ed30d70cdb50b5de271 (run 81); this does not certify the device.

## Automated gate
- GitHub Verify project: API/web unit tests, PostgreSQL emulator and real PostgreSQL acceptance, mobile bundle/release guard, browser accessibility.
- Reproducible 39 original bundled 3x transparent icons; no added dependencies.
- Verify Render commit is live and Neon schema remains 10. Do not run a migration for this update.
- Verify release guard; publish OTA only when CI and Render are green.

## Operator gate
| Area | Required physical-device evidence | Status |
|---|---|---|
| Authentication | Login, restore, sign out, role separation | Not verified |
| Notifications | One card per operation, accurate unread, background push and tap, enable/disable | Not verified |
| Attachments | Upload, preview/save/share, camera, QR and barcode, deny invalid file | Not verified |
| PDF and CSV | Handover PDF, import preview/replay, export, all languages | Not verified |
| Administrator | Five workspaces, create/modify test accounts, reset/deactivate, authorization | Not verified |
| Manager | Workload drilldown, assignment, record edits, scheduling and department isolation | Not verified |
| Employee | My Work, task updates, note validation, history, attachments, access revocation | Not verified |
| UI/accessibility | English/Dari/Pashto, RTL, icon clarity, large fonts, gesture/three-button navigation, TalkBack | Not verified |
| Reliability | Offline/reconnect, conflict handling, startup latency | Not verified |
| OTA | Installed runtime 1.4.1 receives latest preview update; reopen and observe new icons | Not verified |

Use temporary test fixtures only. Never share passwords, credentials or push tokens in screenshots. A failed or unverified device gate remains open; fix and retest before production. A new APK is not required for this icon refresh. No production certification, EAS publish, or live test writes performed by this phase. Phase 8 hardening may proceed in parallel with outstanding device tests, but production release is blocked until accepted.

## PowerShell
```powershell
cd D:\projects\hpl
git pull --ff-only origin main
npm test
node scripts/generate-nav-icons.mjs --check
cd mobile
npm run release:check
$env:HPL_INSTALLED_RUNTIME = "1.4.1"
npm run update:preview -- --message "Phase 7H - consolidated verification and icons"
```
Run publish only after the gates above; the runtime variable is an operator assertion, not a phone probe.
