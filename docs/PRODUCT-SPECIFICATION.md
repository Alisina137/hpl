# FieldOps Suite — Product Specification v1.0

**Status:** proposed product specification for implementation. **Date:** 5 December 2026. **Product owner:** Alisina Sarwari. **Reference implementation:** `FieldOps_Suite_Portfolio_Demo.zip` (a local prototype, not evidence that every requirement below is implemented). **Audience:** an implementation agent building a portfolio-ready, usable web and mobile product. A separate Software Development Workflow governs coding and delivery.

## 1. Executive summary, supplied inputs, and decisions

### Filled inputs from the product documentation prompt

| Input | Filled value |
| --- | --- |
| Application name and idea | **FieldOps Suite**: one organization operations platform with five workspaces—Field Operations, Logistics, Recruitment, Inventory, and Customer Support. One responsive web application and one employee mobile application share the same data and authorization model. |
| Problem | Organizations collect scattered spreadsheets, assignments, assets, delivery events, applicant records, and support cases. Duplicate and invalid records, weak search, unclear ownership, and separate mobile workflows make coordination difficult. |
| Audience and roles | Organization administrator, department manager, department employee. No customer/public account in MVP. |
| Primary goal | Let an administrator configure authorized staff, managers import/manage records in their own departments, and employees receive and update assigned work on mobile; demonstrate reliable, explainable full-stack engineering. |
| Platform | Responsive web dashboard, native Expo/React Native mobile companion (Android first, iOS compatible where feasible), shared REST API, relational database. |
| Business model | **Internal** organization software and portfolio demonstration. No subscriptions, marketplace, or payments. |
| Region, languages, RTL, currency, time | Afghanistan; English, Dari, Pashto from MVP. Dari and Pashto RTL; English LTR. AFN only if monetary values are later introduced. Store timestamps UTC; display Kabul local time, Gregorian for English and Afghan Solar Hijri for Dari/Pashto, with a clear Gregorian reference in CSV/API. |
| Preferred technologies and existing code | Existing demo: React/Vite web, Express/Node API, SQLite, Expo mobile. Preserve working behavior and build on it. Target production-capable version: TypeScript across clients/API, PostgreSQL with migrations; Next.js web is preferred if migration cost does not delay the interview-ready release. Do not silently replace the existing project. |
| Budget/deadline/hosting | Prefer free/local development and no required paid services. Job application deadline from the supplied vacancy: 15 December 2026. A deployed demo is useful but not a prerequisite for a local interview demo. Hosting provider, domain, production database, and Android distribution method are open deployment decisions. |
| References | Supplied HPL Software Engineer vacancy screenshots and discussion; existing FieldOps Suite ZIP and README; MaktabLink's role-specific shared-mobile-app interaction pattern as conceptual precedent. HPL is a reference for job-relevant workflows, **not** the owner of this app or a source of private company data. |
| Constraints | Five complete MVP workspaces; one real authorization system enforced by API; web and mobile share backend; selected field never grants access; CSV/API ingestion, validation, deduplication, searchable records, assignments, testing, auditability. Demo data must be fictitious. |
| Explicit exclusions | Public applicant/customer portal, payments, live tracking, maps, biometric attendance, AI decision making, third-party integrations requiring credentials, production payroll, employer branding or HPL proprietary data. |

**Assumptions:** A deployment represents one organization in MVP; each employee belongs to one department. Admins can access all; managers and employees belong to exactly one. The same person's access to two departments requires either an admin role or a future multi-membership design. Department changes require an administrator. "Field Operations" means site visits/tasks, not time tracking. No legal or employer-specific retention regime is assumed. These decisions keep the portfolio demo achievable and testable.

**Decisions before external launch, not blockers for local MVP:** hosting and deployment ownership; whether users may belong to several departments; actual personal-data retention/consent policy; whether iOS distribution is needed; whether an employer wants different workflows. Do not claim the prototype is production-certified.

### Product principles and measurable outcomes

1. **Permissions come from the server**, never from a field picker, hidden navigation, or a mobile build.
2. **Every record has an owner and a next action**: a clear status, optional assignee, and visible history.
3. **Imports are explainable**: show inserted, updated, unchanged, and rejected counts with row reasons.
4. **Shared mental model**: the five modules use one navigation and interaction pattern, with domain-specific fields.
5. **Low-friction field work**: mobile concentrates on assigned records and status updates; web handles dense management.
6. **Readable by local staff**: English/Dari/Pashto, proper text direction, Kabul time, and usable small-device layouts.

Observable MVP outcomes: (a) admin creates/deactivates an account and its access changes immediately; (b) each module can complete import/create → assign → mobile update → manager review; (c) a repeated import produces no duplicate external IDs; (d) employee access to another module is denied by the API; (e) a reviewer can reproduce these flows using fictitious demo data and documented accounts.

### Scope priorities

| Capability | Priority | Rationale |
| --- | --- | --- |
| Five distinct record workspaces with own fields/statuses | MVP/REQUIRED | Central promise; no placeholder departments |
| Admin/manager/employee auth and server-side scope | MVP/REQUIRED | Cross-role access boundary |
| Search/filter/pagination, record detail/edit and assignment | MVP/REQUIRED | Daily work |
| CSV ingestion with validation, deduplication, preview, error report, export | MVP/REQUIRED | Direct match to job responsibilities |
| Mobile login, authorized workspace, assigned-work list, detail and updates | MVP/REQUIRED | Single companion app with role-specific use |
| English/Dari/Pashto, RTL, accessibility, offline error/retry | MVP/REQUIRED | Regional usability |
| Audit timeline, tests, concise README and sample data | MVP/REQUIRED | Explainability and interview evidence |
| External API connector wizard, push notifications, richer reporting | NEXT RELEASE | Valuable after stable local workflows |
| Multi-organization tenancy, GPS, barcode scanning, full offline write queue | FUTURE | Additional complexity; not needed to prove core use |
| Payments, public portals, AI scoring/auto-rejection | EXCLUDED | Unrelated or inappropriate for MVP |

**Baseline expectations vs differentiators:** no competitor benchmark is asserted. These are product decisions inferred from the supplied work scenarios.

| Capability | Evidence/rationale | Priority | Target role | Proposed behavior |
| --- | --- | --- | --- | --- |
| Secure department access | User's requirement and data privacy | Required baseline | All | One identity, one authorized department except admin |
| CRUD and search | Staff must find and correct records | Required baseline | Managers | Typed forms, searchable/paginated lists |
| Import report and duplicate handling | Vacancy explicitly mentions ingestion and duplicates | Required differentiator | Managers | Preview, validation, keyed upsert, row-level errors |
| Mobile assignment workflow | Staff work outside a desk | Required differentiator | Employees | Assigned-first list and permitted update |
| Five modules in one shell | User's requested consolidation | Required differentiator | All | Common patterns, domain-specific details |

## 2. Roles, permissions, and cross-role handoffs

| Role | First use and landing | Daily work | Owns/controls |
| --- | --- | --- | --- |
| Administrator | Sign in → organization overview; create manager/employee accounts | Manage access; inspect any workspace, records, import history, and audit | Organization-wide user provisioning and configuration |
| Department manager | Admin-provisioned account → own workspace overview | Import/create/edit/archive records; assign staff; review status; export; add employees only to own department if admin permits | All records and assignments in exactly one department |
| Department employee | Admin/manager-provisioned account → mobile My Work; web own workspace if web access is used | Search/read own department; update status/details only on assigned records; review history | Assigned work updates, not account/department assignment |

**Account acquisition:** no self-signup. Admin creates admin/manager/employee accounts; manager may create employees within own department. First login uses a temporary password and must prompt password change before sensitive content; no email service is required. Admin can reset a password and deactivate an account. Deactivation invalidates active sessions. Mobile field selection is an ergonomic filter only: wrong field plus valid credentials returns a generic unauthorized message and does not authenticate into that field. Admin may switch module after login; others cannot. Profile permits own password change and preferred language; department/role is read-only. No subscription or eligibility gating.

| Operation / scope | Admin | Manager | Employee |
| --- | --- | --- | --- |
| View/search records | Any department | Own department | Own department; assigned-first default |
| Create/edit records | Any | Own | Update only assigned record's permitted status and field-note fields |
| Archive/restore | Any | Own | No |
| Import/export data | Any | Own | No |
| Assign/reassign | Any | Own | No |
| View audit | Any | Own | Only own assigned record timeline with private actors hidden where needed |
| Add accounts | Any eligible role | Employee within own department | No |
| Deactivate/reset accounts | Any other account | No | No |
| Change own password/language | Yes | Yes | Yes |

**Handoffs:** A manager creates/imports a record; it appears in their list immediately. Assigning an active employee in that same module makes it appear in that employee's My Work after refresh (no push in MVP). Employee status change appears in the manager's list and record timeline after refresh; show changed-by and Kabul local time. Revocation/assignment change removes the record from My Work on the next successful fetch and prevents a stale client from updating it. No sensitive candidate details are shown outside Recruitment. Admin access is audited.

## 3. Information architecture and route registry

**Navigation shell.** Web: fixed left sidebar at desktop; top header with workspace name, language and profile; narrow screens use a header drawer and cards instead of a squeezed table. Admin sidebar: Overview, Workspaces (Field Operations, Logistics, Recruitment, Inventory, Customer Support), Team, Profile. Manager: Overview, Records, Imports, Team, Activity, Profile for own workspace. Employee web: My Work, Records, Profile. Mobile: My Work, Records, Profile bottom tabs; admin additionally has a workspace selector in header, manager gets actionable records for own workspace. Detail and edit open stack screens with a back path. Show no unavailable destinations or fake tabs.

| Role | Platform/viewport | Level | Label | Route/screen | Default? | Visibility | Page owner | Phase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| All | Both | Entry | Sign in | W00/M00 | Before login | Public | Auth | P1 |
| Admin | Web | Sidebar | Overview | W01 | Yes | Admin | Admin | P1 |
| Admin | Web | Sidebar | Workspaces → five names | W10, keyed module | No | Admin | Modules | P1–P3 |
| Admin | Web | Sidebar | Team | W14 | No | Admin | Accounts | P4 |
| Manager | Web | Sidebar | Overview | W01, own module | Yes | Manager | Modules | P1 |
| Manager | Web | Sidebar | Records / Imports / Activity / Team | W10/W13/W15/W14 | No | Own module | Modules | P2–P4 |
| Employee | Web | Sidebar | My Work / Records | W10, assigned / all | My Work | Own module | Modules | P2 |
| All | Web | Header | Profile | W16 | No | Signed in | Auth | P1 |
| All permitted | Web | Context | Record detail / edit | W11/W12 | No | Scope/assignment | Modules | P2 |
| Employee | Mobile | Bottom bar | My Work / Records / Profile | M01/M02/M05 | My Work | Own module | Mobile | P2 |
| Manager | Mobile | Bottom bar | Work / Records / Profile | M01/M02/M05 | Work | Own module | Mobile | P2 |
| Admin | Mobile | Header + bottom bar | Select workspace; Work / Records / Profile | M01/M02/M05 | Work | Admin | Mobile | P2 |
| All permitted | Mobile | Stack | Record detail / update | M03/M04 | No | Scope/assignment | Mobile | P2 |

**Route/screen registry.** Module route parameter is one of `operations|logistics|recruitment|inventory|support`; deep links must pass the same server authorization as in-app navigation.

| ID | Parent | Page type / route | Roles | Feature ID | Phase | Entry / exit | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W00 | Root | `/login` | All | F01 | P1 | Entry → permitted landing | MVP |
| W01 | Shell | `/overview` or `/w/:module/overview` | Admin/manager | F02 | P1 | Sidebar → record list | MVP |
| W10 | Shell | `/w/:module/records?view=assigned|all` | All scoped | F02 | P1–P2 | Sidebar/overview → W11 | MVP |
| W11 | W10 | `/w/:module/records/:id` | Scoped | F02/F03 | P2 | List → back to preserved list | MVP |
| W12 | W10/W11 | `/w/:module/records/new`, `/:id/edit` | Admin/manager; assigned employee restricted edit | F03 | P2 | New/edit → W11 | MVP |
| W13 | Shell | `/w/:module/imports` (Preview/History/Export subtabs) | Admin/manager | F04 | P3 | Sidebar → report/W10 | MVP |
| W14 | Shell | `/team` or `/w/:module/team` | Admin/manager | F01/F05 | P4 | Sidebar → account detail panel | MVP |
| W15 | Shell/W11 | `/w/:module/activity` or record History tab | Admin/manager; assigned employee limited | F06 | P4 | Sidebar/detail → origin | MVP |
| W16 | Header | `/profile` | All | F01/F07 | P1 | Menu → previous destination | MVP |
| M00 | Root | Login/field selection | All | F01 | P1 | Open → M01 | MVP |
| M01 | Bottom | My Work | All scoped | F08 | P2 | Login/tab → M03 | MVP |
| M02 | Bottom | Records | All scoped | F02/F08 | P2 | Tab → M03 | MVP |
| M03 | M01/M02 | Record detail, Overview/History tabs | All scoped | F03/F06 | P2/P4 | Card → back to prior list | MVP |
| M04 | M03 | Update sheet | Assigned employee/manager/admin | F03 | P2 | Detail → saved detail | MVP |
| M05 | Bottom | Profile | All | F07 | P1 | Tab → login on signout | MVP |

For W10, W11, W12, W13, W15, M01–M04, instantiate each route/screen for **all five** module keys and apply role gating. No extra blank screens for a module. Unauthorized deep links show a 403 page/screen with “Return to your workspace,” not a misleading blank state. Nonexistent records show 404 and a back link.

## 4. Page and subpage blueprints

### Page inventory

| Page ID | Exact title | Route/screen | Roles | Parent tab | Subtabs | Primary job | Features | Phase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W00 | Sign in | `/login` | All | None | None | Authenticate | F01 | P1 |
| W01 | Overview | `/overview`, `/w/:module/overview` | Admin/manager | Sidebar | None | Review actionable totals | F02 | P1/P2 |
| W10 | Records / My Work | `/w/:module/records` | Scoped | Sidebar | Assigned, All, Archived (manager+) | Find records | F02 | P1/P2 |
| W11 | Record details | `/w/:module/records/:id` | Scoped | Records | Overview, History | Review/act | F03/F06 | P2/P4 |
| W12 | New record / Edit record | `/w/:module/records/new`, `/:id/edit` | Scoped editor | Records/detail | None | Create or edit | F03 | P1/P2 |
| W13 | Imports | `/w/:module/imports` | Admin/manager | Sidebar | Preview, History, Export | Ingest/export | F04 | P3 |
| W14 | Team | `/team`, `/w/:module/team` | Admin/manager | Sidebar | Members, Add employee | Manage accounts | F01/F05 | P4 |
| W15 | Activity | `/w/:module/activity` | Admin/manager | Sidebar | None | Review events | F06 | P4 |
| W16 | Profile | `/profile` | All | Account menu | Account, Security, Language | Self-management | F01/F07 | P1/P5 |
| M00 | Sign in | Login screen | All | Root | None | Authenticate/choose field | F01 | P1 |
| M01 | My Work / Work | My Work screen | Scoped | Bottom bar | None | Assigned-first work | F08 | P1/P2 |
| M02 | Records | Records screen | Scoped | Bottom bar | Assigned, All | Search department | F02/F08 | P1/P2 |
| M03 | Record details | Detail screen | Scoped | List | Overview, History | Review and update | F03/F06 | P1/P2/P4 |
| M04 | Update status | Update sheet | Scoped editor | Detail | None | Save permitted status/note | F03 | P1/P2 |
| M05 | Profile | Profile screen | All | Bottom bar | Account, Security, Language | Self-management | F01/F07 | P1/P5 |

For W10, the employee's All view is read-only for unassigned records; managers/admins use active/archived filters. In W14, **Members** is the default and **Add employee** is visible to managers; the admin creation form also allows managers/admins. Security and language panels are implemented in P1 for English and completed in P5 for all three languages. History tabs appear when F06 ships in P4; their earlier absence is not a placeholder.

### W00 / M00 — Sign in

**Outcome:** authorized entry to correct workspace. Web: split brand/value panel and compact form; mobile: brand header, field chips/select, email, password, show-password toggle, submit. Web field defaults to “My assigned workspace”; mobile may remember last chosen field. Email required and normalized; password required; field must be one of five if chosen. Disabled/loading submit prevents double sends. Wrong credentials and wrong field use a non-enumerating error; show retry. On first login, require new password. On success, admin → W01 or M01 selected workspace; manager → own W01/M01; employee → assigned W10/M01. Lost connection keeps form values, offers retry. Password reset in MVP is through admin, clearly linked as “Contact your administrator.” Language switch available before login. Keyboard stays usable, focus moves to first invalid field, password never logged.

### W01 — Overview

**Outcome:** spot the next action; no decorative analytics. Admin shows five department cards (open count, assigned count, last import, link to records); manager shows own department totals by status, unassigned count, latest import, recent changes. Data from summary endpoint, fetched after login and explicit refresh. Clicking a count opens filtered W10. Zero counts display 0 with actionable create/import link for manager. Loading skeleton, error/retry, stale timestamp and permission behavior explicit. Desktop 3-column cards, tablet 2, phone 1. The current demo's compact summary can be retained while expanding admin overview.

### W10 / M01 / M02 — Records and assigned work

**Outcome:** find, open, and act on the right record. W10 top: title, short scope caption, primary New (manager/admin); compact counts; search field; status, assignee and sort filters; result count; table with name/ID, domain-specific preview, status, assignee, last update and row action; pagination at 20/50 per page. Employee defaults to Assigned and may switch to All department records read-only. M01 defaults to assigned records (20/page with load-more); M02 searches authorized department, with status chips and assigned filter. Search covers ID and name, optionally supported domain fields explicitly indexed; 300 ms debounced, URL-persisted web filters. Empty database offers manager import/new; empty assigned view explains that a manager assigns work; zero search result offers Clear filters. Show loading rows, refresh, offline read snapshot labeled stale and no unsynced write claim. On phones web tables become stacked record cards with same actions and readable long values. Row opens W11/M03 and back restores scroll/filter/page.

### W11 / M03 — Record detail, Overview and History

**Outcome:** understand current status, domain data, ownership and changes. Header contains name, external ID, status badge, assignee, last updated; Overview tab lists required and optional module fields, comments/field note if allowed, and actions; History tab shows timestamp, actor and action, with access filtered by scope. Admin/manager can Edit, Assign, Archive; assigned employee can Update status and field note, never reassign or change external ID. Archive requires confirmation and a reason; archived record is excluded from active default list but viewable through Archived filter. Restoring requires manager/admin and collision check. Mobile overview is a vertical card, History its second tab; status update opens M04 sheet. Loading, 403, 404, network error, archived/read-only, and concurrent edit conflict each have a distinct message and back/retry. Do not lose changes silently when navigating away.

### W12 / M04 — Create, edit, and mobile update

**Outcome:** save a valid record and see it in detail. W12 on desktop is a dedicated form route with domain sections; on narrow web, single-column form. Required universal fields: external ID (1–80 chars, immutable after creation), name (1–160), status (defaults to first legal status). Optional domain fields appear in the table below; no unknown/free-form backend fields. Assignment optional and selected from active employees in same module; setting it creates audit event. Trimming and inline validation occur before submit and server repeats them. Duplicate external ID yields field error and preserves input. Success → detail with toast and updated list; cancel returns to prior page, confirms if dirty. M04 contains allowed status options according to transition rules plus field note (0–1000 chars), save/cancel; no mobile creation/import in MVP. All saves use version/updated-at precondition; stale version returns conflict with Reload and Review choices.

| Module | Required extra fields | Optional fields | Identity and preview |
| --- | --- | --- | --- |
| Operations | Site/location, task description | Priority (Low/Normal/High), contact, planned date, field note | External task ID; location + priority |
| Logistics | Origin, destination | Driver, tracking reference, expected date, field note | External shipment ID; origin → destination |
| Recruitment | Position, candidate name, contact method | Source, interview date, non-sensitive note | Applicant ID; position + current stage; avoid displaying contact in unrelated lists |
| Inventory | Asset name, serial number, location | Holder, category, acquisition date, field note | Asset ID; serial + location; serial unique within organization |
| Support | Subject/customer display name, contact channel, description | Priority, contact address, field note | Case ID; priority + channel |

Phone/contact fields must be text, not numeric, to preserve +93/leading zeros. Dates accept ISO dates via API; local date-picker formats follow language preference. Display user content as entered; never machine-translate private records.

### W13 — Import & export: Preview, History, Export

**Outcome:** safely ingest clean records and explain every outcome. **Preview** subtab contains CSV file picker (UTF-8, up to 500 KB / 1,000 data rows in MVP), downloadable sample per module, column mapping preview, valid/invalid/duplicate markers, and explicit Confirm import. Required columns: external ID, name, plus module required fields; optional columns from W12; unexpected columns prompt mapping or rejection, never silently discarded. A repeated key inside the same file follows documented “last valid row wins,” with preview exposing this; existing matching key is updated, preserving assignment unless explicitly mapped by a permitted manager. Reject rows individually for missing/invalid values. A malformed CSV header/file aborts the whole import. Import is transactional for valid rows and idempotent under repeat submission via import job ID; confirm shows inserted, updated, unchanged, rejected and downloadable row report. **History** lists import actor/time/module/counts, report link and clear status, latest first, paginated. **Export** offers active/archived/current-filter CSV with safe escaping, UTF-8 BOM optional for Excel, and export event in audit. Manager sees own module only; admin can choose module. File read/progress, server error/retry, invalid header, zero rows and conflicting import states are specified. No remote connector in MVP.

### W14 — Team

**Outcome:** provision the correct account without granting unwanted access. Table: name, email, role, department, status, last activity; search/filter active/deactivated. Create panel: name, email, role and department (admin); manager form fixes role=Employee and department=own; temporary password generated server-side or entered once with strength requirements. No password displayed after dismissal. Admin actions: deactivate/reactivate, reset temporary password, change role/department after confirmation; admin cannot deactivate their own last active admin account. Manager cannot edit roles or deactivate users. Deactivation revokes sessions and unassigns or retains assignment according to rule BR-010 (retain historical assignee, mark unassigned for active work); before action, show impact. Audit every change. Empty, duplicate email, stale edit, network error and permissions have useful messages.

### W15 — Activity

**Outcome:** review what changed and by whom. Timeline with record link, actor, action, before/after relevant fields, timestamp; filter by action/date/user for managers/admin. Module scope is enforced server-side. Detail History is a filtered instance. Employee sees only events on currently assigned records, with sensitive account actions omitted. Pagination and empty state. No editable audit entries.

### W16 / M05 — Profile

**Outcome:** see role/department, change language, change own password and sign out. Current password required, new password at least 10 chars; after change, revoke other sessions. Language persists per user and locally until save. Account status/role read-only. Sign out clears local token; mobile secure storage is cleared. Offline change is unavailable with explanation and retry. Web profile in header menu; mobile Profile bottom tab.

**Shared visual behavior:** Web 1440px canvas with sidebar 240–264px, content max width 1280px; tablet collapses sidebar; phone uses drawer and 16px padding. Mobile uses safe areas, 16–20px horizontal padding, 44px minimum touch targets. Use skeletons for initial fetch, inline errors near fields, toast for noncritical success, full-width recoverable error for failed list fetch, and confirmation only for destructive/impactful actions. Every visible button must lead to an outcome.

## 5. Feature catalog, journeys, and business rules

| ID | Feature and owner | Preconditions → result | Failure/recovery and acceptance |
| --- | --- | --- | --- |
| F01 | Identity/account access; admin | Provision → first login/password change → scoped session | Wrong field/token denied; deactivate revokes session; A01 |
| F02 | Five record lists/search; scoped staff | Auth → list/filter/detail | Empty/loading/403/404/long list; A02 |
| F03 | Record lifecycle/assignment; managers, assigned employees | Create → assign → update → review/archive | Invalid transition/conflict/other department denied; A03 |
| F04 | CSV ingestion/export; managers | Preview → validate → confirm → report/export | File/row errors and retry, stable deduplication; A04 |
| F05 | Team access; admin/manager | Create employee → give temporary credentials → activation | Duplicate/disabled/wrong-scope protected; A05 |
| F06 | Audit/history; scoped staff | Successful mutation → immutable event → history | Scope enforced, no missing actor/event; A06 |
| F07 | Localization/profile; all | Set language/password → persisted cross-device preference | RTL/mixed-text/readability/revocation; A07 |
| F08 | Mobile companion; all scoped | Select field → login → assigned list → update | Wrong field denied, offline/retry, stale assignment denied; A08 |

**State machines:** Operations Open → Assigned → In progress → Completed; Logistics Pending → In transit → Delivered, with Exception reachable from Pending/In transit and manager recovery to In transit; Recruitment New → Screening → Interview → Hired, with Rejected reachable from New/Screening/Interview (add Rejected to status options); Inventory Available → Assigned → Maintenance → Available or Retired (Retired manager-only); Support Open → Investigating → Resolved → Closed, with Resolved → Investigating for manager reopen. Managers/admins can move back one stage with an audit reason; employees can make forward transitions on assigned records, except Hired, Rejected, Retired and Closed require manager. Archived is an orthogonal lifecycle flag available to managers/admins only, not a status that employees set. Existing demo statuses differ in a few places; migration maps legacy values before exposing new transitions.

**Numbered rules:**

- **BR-001** Every API query/mutation must derive effective module scope from server session; selected field and route are never authority.
- **BR-002** Admin has all modules; manager/employee has one assigned module; role and department edits revoke old sessions.
- **BR-003** Only active same-module employees can receive assignments. Employee updates require current assignment at request time.
- **BR-004** External ID is unique per module and immutable after create; inventory serial number is unique organization-wide when present.
- **BR-005** CSV row validation uses same field and status rules as manual creation; unknown columns require mapping/rejection.
- **BR-006** Duplicate file/existing keys are visible in preview; last valid row within a file wins; repeat import is idempotent and counts unchanged.
- **BR-007** All mutations, imports, exports, account changes, archive/restore and access changes emit audit events with actor and timestamp.
- **BR-008** Clients provide record version on update; conflict returns 409 and latest record, with safe review rather than overwrite.
- **BR-009** Archive is reversible for manager/admin; no hard delete in MVP; archived records remain in history/export when selected.
- **BR-010** Deactivating an employee revokes sessions; active assigned work becomes unassigned and needs manager reassignment; history retains prior actor identity.
- **BR-011** Store UTC and immutable event times; display Kabul local time, never derive permission from client time.
- **BR-012** Demo user data is invented; no actual candidate/customer personal information is preloaded.

**Key end-to-end journeys:**

1. Admin W14 creates Logistics employee → temporary credentials shared privately outside app → employee M00 selects Logistics, changes password → M01 shows empty assigned message until assignment.
2. Manager W13 uploads CSV → preview shows two valid rows and one invalid row → confirms → report shows exact counts → W10 searchable records → assigns one in W11 → employee refreshes M01 and opens M03.
3. Employee M04 advances assigned shipment to In transit → API validates assignment/version/transition → W11 and W15 show change; if reassigned mid-edit, save returns 403 with return to My Work.
4. Employee attempts URL/API access to Recruitment while assigned Logistics → server 403; app shows return action, no private data.
5. Manager edits wrong field or stale record → inline validation or 409 with reload/review; no silent loss.
6. Manager archives closed case with confirmation → disappears from active list, remains under Archived and History → restores if needed.

## 6. Design system, localization, and accessibility

**Visual direction:** calm operational interface, deep teal/forest navigation and pale mint highlights; information density on web, focused task cards on mobile. Representative web screen: sidebar, concise heading/actions, four meaningful summary counts, filter toolbar, readable table and right-aligned row actions. Representative mobile screen: dark header, assigned count, search, vertically stacked cards, status control in detail sheet. Avoid decorative charts, gratuitous motion and copied employer identity.

| Token | Value / use |
| --- | --- |
| Brand dark / action | `#12383A` navigation; `#175E51` primary button |
| Accent | `#C6F06C` sparingly for active/brand, not body text on white |
| Canvas / surface / border | `#F5F8F6` / `#FFFFFF` / `#DFE9E3` |
| Text / muted | `#192F30` / `#647D79` |
| Semantic | green success, amber pending/warning, red validation/error; label status in text too |
| Type | Manrope or a compatible Latin heading face; DM Sans or system body. Dari/Pashto font with complete glyph coverage (for example Noto Sans Arabic if locally available). Web title 32–38px, section 18–22, body 14–16, caption never below 12px for essential information; mobile similarly scale with OS settings. |
| Spacing/radius | 4/8/12/16/24/32px scale; cards 10–14px radius, inputs 8px; subtle shadow only to separate elevation |

Buttons have primary/secondary/destructive variants, visible focus rings, disabled and busy states. Tables have sticky header where useful, never trap horizontal scrolling. Lists show total/result range. Modal for desktop assignment, bottom sheet for mobile status, dedicated page for long forms. Icons always have text/accessible names. Motion under 200 ms for state transitions; respect reduced motion. Contrast target WCAG AA, keyboard navigation on web, logical focus return after modal close, screen-reader announcements for errors and import reports, 44×44px minimum targets.

English LTR and Dari/Pashto RTL affect sidebar/drawer placement, breadcrumbs, form labels, alignment, back arrow, and order of status chips. Emails, IDs, URLs, phone numbers and CSV column names remain LTR islands. Translation keys cover navigation, fields, statuses, validation, errors, empty/loading/offline states, screen reader labels and demo instructions; no hardcoded English in active UI. Persist language across sessions. Use locale-aware display for numbers, dates and list sorting, but API/CSV keys and stored dates remain stable in English/ISO. No currency input in MVP.

## 7. Data, API, security, and quality contract

**Architecture:** one modular API serving both clients; relational PostgreSQL target for deployed multi-user use, with a migration from the prototype SQLite data and repeatable sample seed. It may remain SQLite for the local interview build. A Next.js migration is optional until it can preserve tested flows; use existing React/Vite code otherwise. Never store secret keys in clients. REST JSON with consistent `{data,meta}` success and `{error:{code,message,fields?}}` failure for new endpoints; during migration keep compatibility or update both clients atomically.

| Entity | Key fields and constraints | Relationship / query |
| --- | --- | --- |
| User | ID, email unique case-insensitive, password hash, role, module nullable for admin, active, locale, password-change-required | Employee belongs to one module; admin null |
| Session | Hashed token, user ID, expiry, revoked timestamp | Reject on deactivate/role change |
| Record | ID, module, external ID unique within module, name, status, assignee, version, archived-at, timestamps | Indexed module/status/assignee/name; core shared data |
| Module detail | 1:1 operations/logistics/recruitment/inventory/support typed fields | Foreign key to Record, serial uniqueness for Inventory |
| Import job / row result | ID, module, actor, filename checksum, idempotency key, counts, row errors, timestamps | Searchable report; do not store full uploaded PII indefinitely |
| Audit event | ID, actor, module, record/account target, action, safe diff, UTC time | Append only; indexed by target/time |

API capabilities, suggested routes: `POST /auth/login|logout|change-password`, `GET /me`, `GET /modules`, `GET /modules/:module/summary`, `GET/POST /modules/:module/records`, `GET/PATCH /modules/:module/records/:id`, `POST /:id/assign|archive|restore`, `POST /modules/:module/imports/preview|confirm`, `GET /modules/:module/imports|imports/:id|export|activity`, `GET/POST /users`, `PATCH /users/:id`. Every route specifies server-side scope, validation and stable 400/401/403/404/409/413 handling. Paginate server-side (default 20, max 100); escape search terms; reject unbounded exports or stream them; signed file delivery is unnecessary for MVP. Mutations use transactions where a record and audit must commit together. External API ingestion remains NEXT RELEASE behind a source-specific adapter and API credential review.

Security/quality targets: bcrypt/Argon2 password hashes; short-lived sessions or revocable opaque tokens; TLS in deployment; no demo credentials in production; login rate limiting; CORS restricted to known origins; input length/type checks; parameterized SQL; audit redaction of passwords/tokens; least-privilege role checks; encrypted backups when hosted; daily backup and restore drill before storing real user data; no secrets in Git. Target list response <1 second for 20 records on a seeded 5,000-record local dataset; accessibility checks on login/list/form/detail; no mobile write queue in MVP. On connectivity loss, preserve form state, show offline banner and retry; cached mobile reads must indicate their age and cannot authorize edits. CSV report retention default 30 days in a hosted deployment, configurable after employer policy review. Avoid real production claims without testing.

## 8. Vertical-slice implementation roadmap and acceptance gates

**P1 — Secure shell and useful first workspace.** Adapt existing demo to TypeScript incrementally, install reusable tokens and localization structure, account activation/password/profile, API scope, role-specific web/mobile shells. Deliver **Operations** create/list/search/detail/assign/mobile update as first complete slice; keep remaining four module destinations hidden until P2. Pages W00/W01/W10/W11/W12/W16/M00/M01–M05 for Operations; F01/F02/F03/F07/F08; BR-001–003, 008, 011. **A01:** wrong field, revoked token, wrong route 403; account can change temporary password. **A01b:** manager creates/assigns Operations task; employee mobile updates it and manager sees change. Test active/inactive, invalid form, empty list, phone width/RTL. Done when the slice is usable without placeholder pages; demo admin → manager → employee handoff.

**P2 — Four remaining complete workspaces.** Enable Logistics, Recruitment, Inventory and Support with typed domain forms, statuses/transitions, full scoped lists/detail, mobile cards/update, archive/restore and conflict handling. Pages W01/W10–W12/M01–M04 per module; F02/F03/F08; BR-003–004, 008–009. **A02:** each module has one create → assign → mobile update → manager review path; zero/few/many/filtered lists behave correctly. **A03:** serial/external-key collision and illegal transitions blocked; concurrent update 409. Test cross-module denial, every module's form/status and role navigation. Done when all five have complete flows and no dead tabs.

**P3 — Ingestion and export.** Add W13 Preview, History, Export per module; F04; BR-004–006. **A04:** sample file with new, existing, repeated, malformed and invalid rows yields preview and exact report; reimport changes zero duplicate count; unauthorized import/export 403; malformed header aborts with original data intact. Test quoted commas/newlines, UTF-8, large/empty file, concurrent duplicate key. Done when manager can trace each changed/rejected row and export usable CSV.

**P4 — Team management and audit.** Add W14/W15 and W11/M03 History; F05/F06; BR-007/010. **A05:** admin creates manager and deactivates employee; manager can create only own-module employee; disabled session fails immediately; reassignment needed is visible. **A06:** record, import, export and account changes have scoped immutable events. Test last-admin lock, cross-module user creation, actor privacy, paginated activity. Done when complete collaboration has traceable handoffs.

**P5 — Portfolio release readiness.** Finish Dari/Pashto translations and RTL across every active route, sample datasets, interview demo script, reproducible setup, high-impact accessibility fixes, local/deployed environment configuration and regression suite. F07 and all prior IDs; **A07:** full role journey in three languages with mixed email/ID/phone content and locale date, keyboard/screen reader critical controls; **A08:** Android Expo Go or emulator completes login → assignment → update against same backend, offline/retry and return paths work. Regression all five modules, 401/403/404/409, import repeat, reset/deactivation. Done when a reviewer can clone/extract, start services, and run demo/test instructions without hidden credentials or manual DB surgery. Production hosting is a separate authorized step and must not be claimed here.

**Release visibility rule:** The supplied ZIP already shows five modules in prototype form. The roadmap describes the *target quality and completeness*, not an instruction to remove existing prototype navigation while improving it. If an existing feature is functional, retain it; if a newly exposed item is incomplete, finish it within its owning phase or mark the local prototype clearly as a demo while working.

### Coverage and test journey matrix

| Requirement | Feature | Roles | Route/screen | Rule/data/API | Phase | Acceptance | Journey/test |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R01 Scoped login and account state | F01 | All | W00/M00/W16/M05 | BR-001/002, User/Session | P1 | A01 | Login, wrong field, revoke |
| R02 Operations record handoff | F02/F03/F08 | All | W10–12/M01–04 | BR-003/008, Record | P1 | A01b | Create → assign → mobile |
| R03 Four extra domain workspaces | F02/F03/F08 | All | W01/W10–12/M01–04 | BR-003/004, typed details | P2 | A02/A03 | Same journey ×4 |
| R04 Status/archive/conflict | F03 | Manager/employee | W11/W12/M03/M04 | BR-008/009, version | P2 | A03 | Illegal/stale/archive/restore |
| R05 CSV import and export | F04 | Admin/manager | W13 | BR-004–006, Import job | P3 | A04 | Preview → report → repeat |
| R06 Team provisioning | F05 | Admin/manager | W14 | BR-002/010, User | P4 | A05 | Provision/deactivate |
| R07 Audit and history | F06 | Scoped | W15/W11/M03 | BR-007, Audit | P4 | A06 | Follow event across roles |
| R08 Localization/profile/accessibility | F07 | All | All active + W16/M05 | BR-011, locale | P1/P5 | A07 | English/Dari/Pashto RTL |
| R09 Mobile reliability | F08 | All scoped | M00–M05 | BR-001/003/008 | P1/P2/P5 | A08 | Auth/update/offline/retry |

## 9. Risks, exclusions, and completeness audit

**Risks:** (1) Five modules plus multilingual native/web scope is substantial; implement one complete reusable vertical slice, then instantiate four typed modules. (2) Real candidate/support records are sensitive; use fictitious data until access, backup and retention are approved. (3) SQLite demo differs from PostgreSQL deployment; migration needs constraints, collations and transaction review. (4) Phone-to-local-PC networking and Expo Go version can block demos; prepare emulator/LAN or a tested HTTPS backend before interview. (5) The existing prototype has fewer status, audit and localization capabilities than this target; no unsupported “already complete” claim. (6) Exact HPL internal workflows are unknown; keep employer-neutral terminology.

**Intentional exclusions:** real external integrations, salary/payroll management, maps, notifications, employee multi-department membership, public portals, AI hiring decisions, delete of audit records, offline write queue. They do not appear as disabled tabs. The employer's actual night-shift schedule and salary are unrelated to app behavior.

**Completeness audit performed against this document:** every role has a post-login landing and profile; each of the five modules maps to typed list/detail/form/status/mobile screens; manager-to-employee handoff and authorization denial are specified; imports include preview/error/export; archive, empty/search/long lists, errors, offline and conflicts have paths; all active routes and feature IDs have an owning phase and acceptance gate. Open deployment/policy decisions are identified above. Actual implementation must be verified against these criteria.

## 10. One-page implementation handoff

**Build:** evolve the supplied FieldOps Suite ZIP into one responsive web dashboard and one Expo mobile companion backed by one scoped REST API and relational database. Five employer-neutral workspaces share account, search, assignment, import and audit patterns, each with typed fields and statuses. Keep the existing prototype running while replacing or extending pieces.

**Roles:** Admin (all), Manager (one department management), Employee (one department read; assigned updates). Login field selection is never permission. **Routes:** W00/W01/W10–W16 and M00–M05, instantiated for five module keys where specified in §3. **Critical journeys:** admin provisions → manager imports/creates and assigns → employee mobile updates → manager reviews; unauthorized cross-module request fails; archive and import repeat are explainable.

**Stack:** current React/Vite + Express/Node + Expo + SQLite for fast local demo; TypeScript and PostgreSQL for production-capable target, optional Next.js conversion only with preserved behavior and tests. Hosting and real data use are separate decisions. **Phase gates:** P1 secure Operations slice; P2 other four; P3 ingestion/export; P4 team/audit; P5 localization, verification and interview readiness. Implement navigation, forms, data, permissions, errors and responsive layouts together in each slice. Use §§4–8 for detailed behavior and acceptance. **External prerequisites:** Node/npm, Expo Go or emulator, reachable API, test devices; later hosting, TLS and backup plan. **Do not claim completion** without passing A01–A08 and the role journeys in the traceability matrix.
