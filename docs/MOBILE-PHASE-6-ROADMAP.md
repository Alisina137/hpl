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
