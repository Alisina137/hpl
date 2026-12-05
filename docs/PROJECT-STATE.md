# FieldOps Suite project state

- Repository: https://github.com/Alisina137/hpl (main). User's IDE folder: provided separately; do not commit device-specific paths.
- Product authority: [Product specification](PRODUCT-SPECIFICATION.md). Workflow: user's Software Development Workflow v7 attachment. Existing ZIP demo was used as a source baseline; this repository now becomes the source baseline.
- Current scope: Phase 1 in progress. A local admin can create a department employee, create/assign a record, and that employee can view and update assigned work in the Expo mobile companion using the same API. Employees can update only assigned records' status; Operations moves one stage forward. New accounts must change temporary passwords before accessing records; reset revokes sessions. Sign-in language selection and saved preference cover English, Dari and Pashto; full workspace localization and RTL review remain. Five prototype workspaces remain visible; target complete domain behavior is scheduled by the specification.
- Stack: Node 24, npm lockfiles, Express 5, React/Vite, Expo SDK 57, Node SQLite locally and PostgreSQL adapter for hosted review. Local API port 4000, web port 5173. Schema version 1 migration and one-time admin bootstrap are provided; real Neon connectivity is pending.
- Checks: `npm ci && npm test && npm run build:web`; mobile `cd mobile && npm ci && EXPO_OFFLINE=1 npx expo export --platform android`. CI workflow runs both checks. API tests cover temporary-password denial, change, reset revocation, locale preference and module isolation.
- Demo-only seed is local/synthetic. Do not use the seeded password with real personnel or customer data. SQLite files are ignored by Git.
- Online prerequisites: Neon project connection, controlled migration and bootstrap, HTTPS API, web URL, Expo EAS preview build, EAS project link, environment values, cross-platform role denial and assigned-update checks. No live release is verified yet. Phase 2 remains gated on completion of these checks.
- Database provider: user selected Neon for review. Connection and specific project are pending; use no paid service without a clear cost decision.
- Next step: integrate the verified source into remote main, inspect CI, then configure persistent database/API/web/mobile review services and test the full journey.

## Phase 2A — Department workflow foundation
- Review deployment reported working by owner: Neon hpl-review, Render hpl-review, Netlify ali137-hpl-review, Android EAS preview. Full P1 acceptance not independently verified.
- Introduce domain transition rules and manager-only terminal/recovery decisions; manager recovery requires a reason recorded in audit. Expose allowed choices in both clients. Active same-department employees only for assignment. Extend domain fields and remove login demo prefill/display.
- No database migration needed for these additive JSON fields. Phase 2 remains open: mandatory typed validation, inventory serial uniqueness, archive/restore, durable record versions, import interaction, pagination/mobile detail UX, full A02/A03 tests and hosted manual checks. Existing Phase 1 checks remain tracked. CI and deployed behavior must be verified after delivery.

## Phase 2B — Domain forms and data integrity
- Domain-required fields, date/choice/length checks, reusable field metadata, visible form errors, department-specific form names and multiline controls. Legacy employee status-only updates remain possible; managers must complete missing required fields before editing. Existing payloads preserved.
- Inventory serial uniqueness is case-insensitive and trimmed; API preflight plus SQLite/PostgreSQL unique indexes prevent duplicates (including imports); migration 002 is additive and refuses existing duplicate data. In-memory PostgreSQL compatibility tests use preflight rather than the real expression index.
- Full typed relational detail tables, archive/restore, durable versions, detailed dashboard/mobile navigation, and hosted acceptance remain open. No full Phase 2 closure yet.

## Phase 2C — Department dashboards and record interfaces
- Admin organization overview; per-department real record/assignment totals and status breakdowns; specialized record columns and read-only detail modal. Scoped API detail/summary, assignment filters, numeric PostgreSQL counts; overview admin-only.
- Mobile My Work, Records and Profile tabs; server-side status/assignment filters, pagination, full assigned count, fresh record detail and reason field for manager recovery. Existing app clients remain compatible. No schema migration.
- Tests cover overview role isolation, summary counts, assignment filtering and detail authorization. Full locale/RTL polish, durable versioning, archive/restore, and hosted acceptance remain pending; Phase 2B manual checklist not fully confirmed.

## Phase 2D — Archive and optimistic concurrency
- Add schema migration 003 (version and archived_at), default active lists, manager/admin archive and restore, archived export scope, archive exclusion for employees. Existing rows remain active, with version 1. Version preconditions required for record edits, assignment and lifecycle actions; version increments on imports too. Atomic edit plus assignment in web save. Conflict responses include latest scoped record for review. Archive is not deletion.
- Older installed Android APKs cannot send required record versions and will receive HTTP 428 on writes: rebuild before testing mobile updates. No account changes. Tests added for stale edits, archive permissions, restore, import protection. Hosted acceptance and full P2 closure remain pending.

## Phase 2E — Acceptance integration
- Review P2 A02/A03 against product specification. Add optional atomic assignment on create, employee field notes for all five departments, record history in web and mobile details, required archive reasons, dirty-form cancel confirmation, and reassignment conflict denial. Add isolated API handoff tests for five workspaces, pagination, stale saves, scoped permissions and archive/restore. Existing demo SQLite and pg-mem tests retained.
- Phase 2 remains awaiting CI and hosted manual acceptance. Existing installed APK requires replacement for versioned edits. Do not modify Expo app.json/project binding in Git until the owner's local EAS project configuration is reviewed. Dedicated web routes/deep links, full localization, relational detail tables, and UI/device acceptance remain incomplete; do not mark full spec closure until addressed or explicitly deferred.

## Typography refinement before Phase 2 Android build
- Web and mobile use Inter for English, Vazirmatn for Dari, and Noto Sans Arabic for Pashto, with regular through extra-bold weights. Web uses Google Fonts CSS with local fallbacks; mobile bundles fonts with expo-font and falls back to system fonts on a loading error. Mobile font loading does not require a network request at runtime. The existing Expo app.json, project link, backend and database are unchanged. Full language translation and on-device visual checks remain separate acceptance tasks.

## EAS Update preparation
- Preview build profile now uses channel and environment preview. Added mobile configuration validator and explicit update:preview publishing command; see docs/EAS-UPDATE.md.
- Pending authenticated local setup: SDK-compatible expo-updates install, EAS update:configure using the existing project ID, fingerprint runtime verification, preview API environment configuration, commit generated config/dependency lockfile, and first compatible APK installation. No actual OTA publication or device verification yet. Existing database, app identity and signing credentials untouched.

## Phase 3A — CSV validation and preview
- Strict UTF-8 byte and row limits, quote/header validation, physical line numbers, canonical column mapping with unknown-column rejection, last valid duplicate ID winner, existing record/serial checks, transition validation, unchanged classification. Preview is read-only; explicit confirm requires current preview token, revalidates under transaction, updates via record version and audits changes. Optional omitted values and assignment are preserved. UI includes sample CSV, row outcome filters/pagination and downloadable immediate report. Existing export remains available.
- Phase 3 remains open: durable import job IDs/idempotent replay and full persistent row reports/history (3B), safe filtered exports and export auditing (3C), full A04 and hosted acceptance (3D). Conservative serial reservation rejects reusing an existing serial belonging to another ID even if the file also changes that owner's serial. No schema migration or native mobile changes in 3A. Phase 2 device acceptance and OTA activation remain unverified.

## Phase 3B — Durable import jobs and history
- Migration 004 adds nullable job key, request hash, unchanged/superseded counts, saved row report and source name to existing import records. Unique job key claims occur inside the same transaction as record writes; identical confirmation retries return the original job/report instead of applying data again. Reusing a job with a different request is rejected. A fresh preview produces a new job key.
- Preview, History and Export subtabs; paginated scoped history with actor, time, source, counts, outcome, historical row inspection and safe CSV download. Legacy jobs retain original counts/errors; unknown counts shown as unavailable, not zero. Source CSV itself is not stored. Failed/aborted transactions do not become completed jobs. No mobile changes.
- Tests cover replay, changed request denial, saved history/report scope and new previews. Phase 3C filtered export/audit and 3D acceptance remain open; hosted validation pending.

## Phase 3C — Advanced CSV export
- Shared record list/export filters for name/ID, status, assignment (including assigned to anyone), active/archived/all. Export subtab can reuse current list filters; read-only preview shows count, columns and first ten rows. All matching rows exported up to 10,000, with explicit overflow error rather than truncation. Header-only output supported. Full report includes ownership/timestamps/version; import-column format excludes metadata. Optional UTF-8 BOM, shared formula-injection protection and proper CSV escaping. Protected text may be prefixed with apostrophe, so output is not a lossless backup.
- Generated exports recorded in existing audit table, paginated scoped activity with actor/date/count/format/filter categories; raw search and row contents not logged. Preview does not create audit event. Export count reflects generated response, not confirmation of local download. No schema, dependency or mobile changes. A04 final acceptance, live frontend verification and actual PostgreSQL concurrency tests remain pending.

## Phase 3D — A04 final integration
- Added five-module end-to-end acceptance fixtures for mixed row outcomes, repeat import, saved reports, malformed headers, UTF-8, export/revalidation, limits, permission and same/different-job concurrency; separate isolated PostgreSQL 16 CI service applies all migrations and runs the A04 suite. pg-mem does not simulate parallel transactions. No hosted database test writes.
- Fixed explicit empty CSV row handling, malformed-row ID reporting and fallback to an earlier valid inventory candidate if a later candidate has a duplicate serial. Immediate/historical CSV safety consistent; pasted CSV clears prior filename. Structured JSON request errors and bounded import-specific body parser. No schema migration or mobile changes.
- See docs/PHASE-3-ACCEPTANCE.md. CI and hosted manual signoff pending at implementation; no formal phase closure until verified.

## UI refinement after Phase 3D
- Reusable accessible password visibility control for all existing web password inputs (login, current/new/confirm password, create account) and mobile login/password-change fields. Starts masked, localized toggle labels, hides when cleared or disabled. No native dependencies added.
- Import and Export configuration cards share a responsive two-column grid on wide screens and stack on narrow screens. File chooser, collapsible requirements, full-width review tables, import history and export activity retained. No backend, data, native config or database changes. Live Netlify screenshot showed older 3A layout; latest deploy must be verified separately. EAS Update configuration is now committed, but installed APK compatibility and publication are not verified.

## Development deployment policy — Netlify freeze
- Owner explicitly requested local web development preview only because Netlify credits are exhausted. No Netlify deployment or build requests until explicit permission at project completion. Keep main branch pushes and GitHub CI. Repository Netlify ignore guard skips normal Git-triggered builds; owner must stop builds in site settings to fully enforce the freeze. Preserve existing site, redirect and release settings for later reactivation.
- Default `npm run dev:web` binds to 127.0.0.1:5173 and proxies to existing Render API. Existing Neon accounts/data accessible; writes affect hosted data. Optional `FIELDOPS_API_PROXY=http://127.0.0.1:4000` points at an independently started local SQLite API. Web production build still available for CI. No changes to mobile, database or API. Netlify live acceptance replaced with localhost UI verification; final hosted acceptance deferred until owner approves redeployment.

## Readability refinement
- Owner confirmed local web preview works and Netlify builds have been stopped in the dashboard. Keep Netlify frozen until explicit approval.
- Increased regular web copy from 13 to 15px, form values to 16px, form labels/tabs/buttons to 14px, tables to 14px and sidebar navigation to 15px; secondary metadata now generally 12–13px. Adjusted spacing, control heights, long names, wrapping and narrower layouts. Android body and field values use 15–16dp, labels 12dp, navigation 14dp; preserved main heading and metric sizes, font families and font scaling. No native dependencies or backend/database changes. Browser and phone visual acceptance pending.

- Web sidebar sign-out action now uses inline SVG and localized visible text below the profile rather than an unsupported power glyph. Available on narrow screens as well. Existing logout handler preserved; no backend, mobile, or deployment configuration changes. Netlify remains frozen.
