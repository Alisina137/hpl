# Phase 6 — Mobile expansion
Approved start: 6A. Maintain shared backend, server-side authorization and existing web behavior. Do not introduce placeholder destinations or make web/Android releases without explicit approval.
| Phase | Scope |
|---|---|
| 6A | Screen architecture, shared components, tokens, domain presentation, motion |
| 6B | Login, onboarding, header and role-specific navigation |
| 6C | Role dashboards |
| 6D | Department-specific cards, virtualized lists, filters |
| 6E | Record details, create/edit, assignments, archive |
| 6F | Department workflows and calendar |
| 6G | Team and account management, handover PDFs |
| 6H | Activity and audit |
| 6I | CSV transfers and document sharing |
| 6J | In-app and push notifications/reminders |
| 6K | Attachments, scanning, connectivity/security |
| 6L | Localization, accessibility, performance, real Android acceptance |

6A reorganizes existing screens under mobile/src, with a thin Expo entry and coordinator, auth screens, dashboard metrics, record screens, profile feature, navigation components, shared UI and theme tokens. Root localization and transport remain shared with web. Compatibility exports preserve existing imports. Existing three tabs and backend operations stay unchanged. Expo Router is deferred to 6B for a separate native dependency/runtime compatibility review; no route placeholders are added in 6A. No package or schema change. Native screenshot and device testing remain mandatory. Use only fictitious data.

6A checks: mobile metadata vs backend, status color contrast, read-only/assigned update presentation, unchanged API/web regressions, Android bundle. Manually sign in each role, switch languages, browse all five workspaces, update permitted record, verify history, password change, session recovery, reduced-motion setting and skeleton geometry on a real phone. Server remains sole permission authority. Later phases will move orchestration into focused hooks as navigation changes; don't claim this increment completes the app expansion.

Transport and persisted-session parsing now live in `src/services` with contract tests. This increment preserves the existing session key and stored JSON format; installed compatible clients do not need a data migration.

## 6B — Role navigation and authentication
Employee Home/My work/Records/Profile; manager Home/Records/Team/Activity/Profile; admin Overview/Workspaces/Team/Activity/Profile. All destinations work with actual existing scoped API data. Home provides basic summaries; advanced dashboards (6C), account actions (6G), advanced audit (6H) remain scheduled. Workspace directory enters selected department and Back returns to directory. Modern login with explicit assigned-workspace option, advanced connection settings, duplicate-submit lock and configured HTTPS release endpoint. Existing stored sessions on another endpoint are cleared in release instead of sending credentials elsewhere; development can use a trusted LAN/emulator. Retained Expo AppEntry and explicit guarded state navigation with Android Back; no Expo Router/native runtime change, separately review migration if needed. No new dependency, backend, schema, or deployment change. Manual Android visual/device acceptance remains pending.

6C dashboard definitions: all counts exclude archived records; employee counts are assigned to current user only. Finished is domain-specific terminal/resolved state, not necessarily success. Deadline buckets exclude finished records and use Kabul day; upcoming next seven days excluding today. Inventory acquisition is historical, not a due date; support has no deadline field yet. Drilldown uses same classifier and current Kabul day. Workload is assigned record count, not employee performance rating. No fabricated productivity, SLA or location data.

6C mobile home uses native cards and bars, tappable scoped metrics/statuses, manager workload (outstanding count, not rating), department drilldowns, recent updates, and attention list. Admin global totals are informational; use the individual department metrics for drilldown. User can remove the dashboard filter from the record list. No notification or calendar feature added yet. Requires API version with dashboard endpoints, no schema/dependency changes.

## 6D — Department-specific lists
Mobile-only list endpoint supports search over displayed card fields, assignment and status, one department-specific filter (priority, driver, position, category, channel), and recent/oldest/name sort across all scoped matches. Uses active records only and preserves employee dashboard assignment scope. Native FlatList renders bounded pages with pull-to-refresh, empty/loading/error states and reset controls. Advanced search currently scans scoped matching rows in memory; benchmark before large-scale deployment. No schema change; backend must be deployed first. 6E remains create/edit/archive/assignment workflows.

## 6E — Advanced record management
Manager/admin scoped create, edit, assignment, archive and restore using existing audited endpoints and optimistic versions. Department forms use mirrored schema; employee status/note path remains separate. Archive browsing is manager/admin only, dashboard metrics remain active-only. Date input is Gregorian ISO with localized digit normalization. No new native dependencies. 6F remains calendar and department workflow enhancements.

## 6F — Department workflows and calendar
Workflow status stages for all five workspaces; schedule calendar for operations, logistics and recruitment using actual persisted dates. Employee schedule scope is own assignments, manager own workspace, admin selected workspace. Gregorian grid with localized day labels and Kabul day; no time-of-day fields or synthetic inventory/support deadlines. Exact day filters use active records including finished statuses. Calendar and advanced filters currently scan scoped rows. 6G remains team/account management and handover PDFs.

## 6G — Team and account management
Manager may create employees in own department; admin can create all roles and modify other accounts with version/impact checks. Mobile handover shows temporary credentials only after successful create/reset, supports explicit native text sharing, clears on dismissal. Mobile PDF file export is not complete: installed APK has no file/print/share-file native module; preserve web PDF and schedule native export with 6I/6K runtime approval. No automatic write retry.

## 6H — Activity and audit
Activity timeline with server-side filters and sanitized event details; record history filters; administrator-only account subject history across workspaces. Actor summary is capped by existing API; manual ID available. Account subject history omits legacy events lacking structured accountId and scans account events before paging. No raw audit reasons, passwords, or withheld field values exposed. Requires backend deployment; no native/schema change.

### 6G — PDF completion
Native PDF generation, Android save-to-selected-folder and PDF sharing implemented; retain text sharing and existing web PDF. Android runtime 1.1.0, requires new APK; no database/API change. Native PDF acceptance (Latin/Dari/Pashto, long password, save/cancel/share, cleanup) remains pending. 6I can reuse these native document modules.

## 6I — CSV transfers and document sharing
Native CSV selection and template saving; server preview/confirm, idempotent replay, row reports, import history, export preview/filters/history, authenticated file save/share. Manager/admin scope only. 1.2.0 Android runtime due to document picker. Existing backend unchanged; device acceptance pending. No attachments or cloud storage yet.

## 6J — Notifications and reminders
Scoped in-app feed, unread/read controls, real date reminders, activity alerts, optional generic remote push. Requires PostgreSQL migration 009; server worker disabled by default until Expo access token and push flag configured. Android FCM project file and EAS credentials required before remote delivery test. Native runtime 1.3.0. Feed bounded to 100 current notices, not full audit history; in-app authoritative.

## 6K — Attachments, camera, scanning and connectivity
Database-backed bounded attachments, native document picker and camera, exact workspace scan lookup, authenticated save/share, current-session foreground recovery, no offline writes. Migration 010 required. Native runtime 1.4.0 reserved for consolidated build after 6L; no APK or OTA published during 6K. File signature checks are not antivirus; storage limits intended for review/pilot use. Device acceptance pending.

## 6L — Localization, accessibility, performance and final release preparation
Improved localized date/time and number formatting, RTL/accessibility, notification list rendering, connection request sequencing, attachment preview cleanup, and expanded SQLite/pg-mem/real PostgreSQL regression coverage. Added a frozen 1.4.0 native configuration baseline and explicit OTA runtime check. No new native dependency, no runtime bump beyond 6K. Actual phone acceptance, live push and production-scale load/security testing are separate release gates; no automatic deployment or build.
