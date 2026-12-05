# FieldOps Suite

A portfolio demonstration of one operations platform with five workspaces: **Field Operations, Logistics, Recruitment, Inventory, and Customer Support**. The web dashboard is for managers and administrators; the Expo mobile companion lets employees view their department's records and update work assigned to them. Both use the same API and database.

## Current development workflow — local web preview (Netlify paused)

Netlify deployment is frozen until the project owner explicitly approves resuming it. Keep GitHub main and CI active; use the local Vite web development server for visual acceptance. Existing Render API and Neon database remain the shared backend. No new Netlify builds, previews, or manual deployments should be requested.

From the project root:

```powershell
npm ci
npm run dev:web
```

Open http://127.0.0.1:5173. The local server proxies `/api` to the hosted Render API, so existing accounts and records work without exposing a database connection string to the browser. Keep the terminal open. Do not set `VITE_API_URL` to a direct external URL for this preview; the same-origin proxy is used. The local web preview writes to the hosted database: use test records carefully.

For completely isolated API testing, start the local API with no `DATABASE_URL` in one terminal, and in another PowerShell terminal run `$env:FIELDOPS_API_PROXY = 'http://127.0.0.1:4000'; npm run dev:web`. This uses local SQLite/demo accounts, not hosted data. Remove the override with `Remove-Item Env:FIELDOPS_API_PROXY` before returning to hosted API preview.

The repository has a temporary Netlify `ignore = "exit 0"` guard for Git-triggered builds. The site owner should also set Build status to Stopped builds in Netlify project settings; the ignore guard is not a substitute for the dashboard setting and does not block build hooks. Preserve existing Netlify site configuration for eventual release. Remove the guard and reactivate builds only on explicit approval.

## Isolated local development

Requirements: Node.js 24+, npm, and Expo Go on an Android device if testing mobile.

```bash
npm install
npm run dev:api
```

In another terminal:

```bash
$env:FIELDOPS_API_PROXY = 'http://127.0.0.1:4000'
npm run dev:web
```

Open http://127.0.0.1:5173. For the mobile client:

```bash
cd mobile
npm install
npm start
```

On the Android emulator, the initial mobile API address `http://10.0.2.2:4000` points to your computer. On a physical phone, enter `http://YOUR_PC_LAN_IP:4000` in the login form. Phone and PC must be on the same network; allow TCP 4000 in your firewall. For a remotely deployed server, use an HTTPS API address. Expo Go version must be compatible with the installed Expo SDK.

### Demo credentials

| Account | Email | Password | Access |
| --- | --- | --- | --- |
| Administrator | `admin@demo.local` | `DemoPass2026!` | All five workspaces, imports, records and team management |
| Operations employee | `operations@demo.local` | `DemoPass2026!` | Operations only |
| Logistics employee | `logistics@demo.local` | `DemoPass2026!` | Logistics only |
| Recruitment employee | `recruitment@demo.local` | `DemoPass2026!` | Recruitment only |
| Inventory employee | `inventory@demo.local` | `DemoPass2026!` | Inventory only |
| Support employee | `support@demo.local` | `DemoPass2026!` | Support only |

These credentials are **for local demonstration only**. The database is seeded only when empty. The admin can add manager and employee accounts and deactivate accounts. Change credentials before sharing a deployed instance. Set `SEED_DEMO=false` and provision accounts with a separate trusted setup procedure before production use; this demo does not include production account provisioning.

Accounts created by an admin or manager must change their temporary password at first sign-in. Administrators can reset passwords; a reset revokes existing sessions and requires another password change. The sign-in screens offer English, Dari and Pashto; language preference is saved on the account. The rest of the workspace translations and full RTL polish are still in progress.

## Interview demonstration

1. Sign in as admin. Switch between all five workspaces and show each record list.
2. In Logistics → Import & export, upload a CSV with headers `external_key,name,origin,destination,driver,status`. Include a duplicate key and an invalid status. Show inserted, updated, rejected totals. Reimport to show idempotent updates.
3. Create a new record, then edit it and assign it to a Logistics employee.
4. Sign in on mobile as that employee, select Logistics, inspect the assigned record and change its status.
5. Attempt to choose another field at sign in or request `/api/support/records` with the Logistics token: both are denied by the server.
6. Show account creation, account deactivation, search, CSV export, and the tests.

### Example CSV

```csv
external_key,name,origin,destination,driver,status
SHIP-101,First shipment,Kabul,Herat,Ali,Pending
SHIP-101,First shipment updated,Kabul,Herat,Ali,In transit
SHIP-102,Invalid example,Kabul,Kandahar,Sam,Unknown
```

`external_key` is unique **within each workspace**. Valid duplicates update the same record. Invalid rows are reported without hiding valid rows. Imports are wrapped in a database transaction. Records retain their assigned employee when updated through import.

## Access rules

- Admin: access all workspaces, create accounts and deactivate them.
- Manager: access their own workspace, add employees to it, create/import/assign/update its records.
- Employee: read their own workspace and update only records assigned to their account.

Employee edits are limited to status. For Field Operations, employees can advance only to the next stage; other module status rules are prototype behavior pending their domain lifecycle work.

The field selector is only a sign-in convenience. The server derives access from the account and checks every protected endpoint. Session tokens are stored as hashes on the server; mobile tokens use the device secure store, and the web session is held in session storage. Passwords are hashed with bcrypt.

## Structure and limits

`api/` is an Express service backed by SQLite through Node's built-in `node:sqlite`; `web/` is React/Vite; `mobile/` is Expo/React Native. SQLite is a relational database suitable for a local demo. A hosted, multi-user deployment should migrate to PostgreSQL, enable TLS, add rate limiting and password recovery, manage secrets, and replace the demo account bootstrap. The current import size is 500 KB or 1,000 rows; search covers name and external ID. Mobile displays the first 20 matching records, and its dashboard count of assignments is based on that displayed page.

Run `npm test` in the project root to check permissions, CSV import, assignment and deactivation.

## PostgreSQL review deployment

The API selects PostgreSQL when `DATABASE_URL` is set; local development defaults to SQLite. The same API routes and authorization rules are exercised by `npm run test:postgres` against an in-memory PostgreSQL-compatible test database. This is not a substitute for checking a real Neon connection.

For an empty Neon database, use **one controlled migration owner** to run `npm run db:migrate` with `DATABASE_URL` in its private environment. Run it before starting the API. The migration is idempotent, tracked as schema version 1, and guarded by a PostgreSQL advisory lock. Then run `npm run db:bootstrap-admin` once with private `DATABASE_URL`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 14 characters. It refuses to create a second administrator. The temporary password must be changed at first login. Do not put values in Git, screenshots or chat. Do not set `SEED_DEMO=true` on the hosted database or expose the local demo credentials online.

Set `VITE_API_URL` to the HTTPS API origin at web build time and `EXPO_PUBLIC_API_URL` to the same origin for the mobile preview build. Verify a real account, an assigned mobile update, cross-department denial, persistence after restart, and CI before declaring the review deployment ready.
