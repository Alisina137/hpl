# FieldOps Suite (HPL portfolio demonstration)

One role-scoped operations platform for Field Operations, Logistics, Recruitment, Inventory and Customer Support. React/Vite web, Express API, SQLite locally or PostgreSQL when configured, and Expo Android companion. Both clients use the same API. This is a portfolio application, not a certified production deployment.

## 1. Run an isolated local demonstration

Requirements: Node.js 24+, npm, Git. In PowerShell:

```powershell
git clone https://github.com/Alisina137/hpl.git
cd hpl
npm ci
npm run demo:local
```

Open http://127.0.0.1:5173. The launcher starts API port 4000 and Vite port 5173 using its own persistent local SQLite database (api/data/portfolio-demo/demo.sqlite). It strips DATABASE_URL and overrides the web proxy, so the hosted database is not used. Stop existing services on those ports first. Ctrl+C stops the launcher and both children. The first launch seeds fictitious accounts; subsequent launches preserve data. Do not expose the local demo API publicly.

Local-only credentials:

| Role | Email | Password |
|---|---|---|
| Administrator | admin@demo.local | DemoPass2026! |
| Operations employee | operations@demo.local | DemoPass2026! |
| Logistics employee | logistics@demo.local | DemoPass2026! |
| Recruitment employee | recruitment@demo.local | DemoPass2026! |
| Inventory employee | inventory@demo.local | DemoPass2026! |
| Support employee | support@demo.local | DemoPass2026! |

These are intentionally public local fixture credentials, not hosted credentials. Create managers from the Team access screen; newly created accounts require a password change. The account handover PDF contains a temporary password: share privately and delete after use.

## 2. Mobile demo

Keep the isolated API running. In another PowerShell terminal:

```powershell
cd mobile
npm ci
npm start
```

Use an Expo Go version compatible with the repository SDK, or an Android emulator/development build. Emulator API address: http://10.0.2.2:4000. Physical phone: use the PC's LAN IPv4 address and port 4000 in the app's API address field; same trusted local network and firewall access required. If the LAN connection is unavailable, use an authorized HTTPS review backend and corresponding accounts. Do not use local demo credentials against the hosted database. Expo Go/bundle compilation alone does not establish device acceptance.

## 3. Review the five workspaces

Use the fictitious sample CSVs in [demo/samples](demo/samples). Every file has canonical headers, two distinct valid records, one superseded duplicate row and one invalid row. On a clean dataset the preview should show 2 inserted, 1 superseded, 1 rejected. Confirm once; repeat preview should show 2 unchanged, 1 superseded, 1 rejected. The actual result varies if you have edited or imported the IDs previously.

See [interview demo](docs/DEMO-SCRIPT.md) and [release acceptance checklist](docs/PHASE-5D-ACCEPTANCE.md).

## 4. Current hosted review workflow

Netlify remains frozen until explicitly approved. Normal `npm run dev:web` uses the Render API (https://hpl-review.onrender.com) by default. It writes to hosted Neon, unlike `npm run demo:local`. Use only authorized review accounts and test records. Do not set VITE_API_URL for the normal same-origin proxy. For manually started local API, unset DATABASE_URL and set FIELDOPS_API_PROXY=http://127.0.0.1:4000 in the web terminal. Do not mix these environments.

PostgreSQL schema 8 uses tracked idempotent migrations. For a new empty database, use a private DATABASE_URL and one migration owner to run npm run db:migrate, then npm run db:bootstrap-admin with unique ADMIN_EMAIL and ADMIN_PASSWORD (14+ characters). Do not commit credentials. Production refuses demo seeding. Existing hosted review database already has schema 8. Never run acceptance fixtures on it.

The existing Android project, package and preview channel are preserved; see [EAS update instructions](docs/EAS-UPDATE.md). No deployment or store publishing is automatic from these instructions.

## 5. Features and constraints

- Admin: all workspaces and scoped provisioning. Manager: own workspace, employee provisioning, record/CSV management. Employee: read active workspace records; update assigned status and field note only, following server-defined transitions.
- Record version checks prevent lost updates, with assignment/role checks and audit events. Archive/restore is manager/admin only. CSV limits: 500 KB, 1,000 data rows; export up to 10,000 matches. Reports default to 30-day access in production; detailed data is not physically deleted.
- English/Dari/Pashto UI, RTL, Solar Hijri display and date entry with canonical ISO dates. Unknown diagnostics may remain untranslated; manual linguistic review is pending.
- Skeleton loaders, reduced-motion handling, keyboard focus, responsive navigation. Mobile pagination uses API totals. Network recovery keeps in-memory reads and prevents automatic write replay; no persistent offline write queue.
- TLS for hosted endpoints, bcrypt, opaque revocable sessions, origin allowlist, process-local authentication rate limiting. Hosted daily encrypted backup and restore drill, proxy topology, native device and screen-reader acceptance remain release gates.
- No full TypeScript or Next.js conversion: existing working stack retained as the product specification permits incremental migration.

## 6. Verify

```powershell
npm test
npm run test:postgres
npm run test:performance
npm run build:web
cd mobile
npx expo export --platform android --output-dir ../tmp/android-bundle
```

CI also runs real isolated PostgreSQL acceptance and Chromium checks. Unit/API and browser tests do not replace actual Android, PDF visual, localization and accessibility sign-off. See [project state](docs/PROJECT-STATE.md), [security](docs/PHASE-5C-SECURITY.md), [data protection and recovery](docs/PHASE-5C-DATA-PROTECTION.md). Never use real staff information for the portfolio demo.

### Mobile connection settings (Phase 6B)
In Expo development, open Connection settings below the sign-in card to configure a trusted LAN API or emulator address. Installed release builds use the configured EXPO_PUBLIC_API_URL HTTPS origin (default review service); the address is read-only. Changing the release endpoint requires a compatible rebuilt/published bundle with explicit configuration. A stored session from another origin is cleared rather than forwarding its token. Do not use hosted credentials on the local fixture. Role-specific navigation is based on the authenticated server role; the sign-in workspace selection is not a permission grant.
