# HPL FieldOps consolidated Android release — 1.4.1

**Scope:** Phase 6A–6L code and approved HPL branding, Android package com.fieldopssuite.demo, existing Expo project alisina137/fieldops-suite, preview channel/environment, runtime 1.4.1 and Android versionCode 6. No new Expo project, no repeat APK per phase. Branding 1.4.1 supersedes installed 1.4.0 because Android launcher labels and icons are native resources. Native dependencies and Firebase configuration are unchanged. The APK is not created by these checks. Only build after CI is green, database migration 010 and Render backend deployment are verified, and the operator explicitly approves. Prior runtime APKs cannot install native modules using OTA.

## 1. Preflight (PowerShell)
```powershell
cd D:\projects\hpl
git pull --ff-only origin main
npm ci
npm test
cd mobile
npm ci
npm run release:check
npx expo install --check
```
Confirm the existing EAS preview file variable GOOGLE_SERVICES_JSON and Android FCM V1 credentials; do not commit keys. Keep the existing Render push settings, and review live delivery separately. If a dependency/config check fails, review the difference instead of bypassing the guard.

## 2. Database and backend
Back up the existing Neon database (review restore procedure first). Use the same current DATABASE_URL as Render. Do not paste credentials into chat, shell history or repository.
```powershell
cd D:\projects\hpl
$secret = Read-Host "Paste your DATABASE_URL" -AsSecureString
$env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $secret).Password
Remove-Variable secret
npm run db:migrate
Remove-Item Env:DATABASE_URL
```
Expected: PostgreSQL schema version 10 is ready. Deploy the latest tested backend on Render, verify /api/health and authenticated attachment and notification routes. Web remains frozen; no new Netlify deployment requested. If auto-deploy is enabled, confirm migration is applied before serving new features.

## 3. Single native upgrade (after approval)
```powershell
cd D:\projects\hpl\mobile
npm run release:check
npx eas-cli build --platform android --profile preview
```
Install the resulting signed APK as an upgrade, keeping the same Android package/signing key. Confirm app version 1.4.1, login, session restore and preview channel. Do not uninstall unless troubleshooting demands it. No build is initiated by the release check.

## 4. Physical Android acceptance
Use a test account and non-sensitive fixtures, not real credentials in exported documents.
- All three roles and all five workspaces; no cross-workspace or unauthorized attachment access.
- English, Dari, Pashto; RTL navigation, numbers, Kabul time, calendar explicitly Gregorian grid, readable layout at default and large font settings; TalkBack, reduced motion, three-button and gesture nav, keyboard.
- Dashboard drilldown, search/filter pagination, assignment/create/edit/archive/restore, date filters, account handover PDF and save/share (Dari/Pashto included).
- CSV template/preview/invalid rows/duplicate handling, import replay, history/export/save/share.
- In-app alerts, read state, deny then allow notification permissions, enable push, background phone and assign from another account, tap generic push, disable push and log out. Actual FCM delivery must be observed; push is best-effort and worker requires backend uptime.
- Attach small PDF/PNG/JPEG, duplicate and oversized/invalid file, image preview, save/share, take photo, deny camera then allow, scan exact record ID and inventory serial, invalid URL rejection, archive and reassignment revoke employee access.
- Disable network during list/read/write, foreground reconnect, expired session, no auto-replay of writes. Verify no stale record from another account.
- Confirm cold startup latency on deployed service and physical device. No benchmark claims until measured.

## 5. OTA proof and subsequent updates
After the consolidated APK is installed and verified, publish a small compatible JS-only change through EAS Update and confirm the update is loaded after reopening the app. Never use OTA to add native modules. The guard checks the pinned dependencies, lockfile, native config and project identity; it is a change detector, not a substitute for native/device QA.
```powershell
cd D:\projects\hpl
git pull --ff-only origin main
cd mobile
$env:HPL_INSTALLED_RUNTIME = "1.4.1"
npm run update:preview -- --message "Compatible HPL mobile update"
```
Set the runtime variable only after verifying installed version; it is a manual assertion, not a device probe. The baseline must be deliberately reviewed and regenerated for future native changes. If an OTA regression occurs, republish a previously verified compatible update or use Expo's rollback controls; do not roll the database back blindly. Confirm backup and data compatibility first.

## Release boundary
CI is automated verification, not physical-device certification. Attachment files are capped database-backed review/pilot storage (100 MiB raw total); no malware scanner. Push delivery, Android camera, OS sharing, Firebase and real user accessibility are not certified until tested. High-volume notification queries and storage need separate load benchmarking. No APK, OTA, backend deploy, or live database mutation is performed by Phase 6L.

## Phase 7H follow-up
Use [Phase 7H acceptance](PHASE-7H-ACCEPTANCE.md) to record real Android acceptance results. The expanded in-app icon set is JavaScript-bundled artwork, not a change to the native launcher asset. Regenerate with `node scripts/generate-nav-icons.mjs` and verify with `node scripts/generate-nav-icons.mjs --check`.
