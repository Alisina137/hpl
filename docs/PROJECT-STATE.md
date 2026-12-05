# FieldOps Suite project state

- Repository: https://github.com/Alisina137/hpl (main). User's IDE folder: provided separately; do not commit device-specific paths.
- Product authority: [Product specification](PRODUCT-SPECIFICATION.md). Workflow: user's Software Development Workflow v7 attachment. Existing ZIP demo was used as a source baseline; this repository now becomes the source baseline.
- Current scope: Phase 1 in progress. A local admin can create a department employee, create/assign a record, and that employee can view and update assigned work in the Expo mobile companion using the same API. New accounts must change temporary passwords before accessing records; reset revokes sessions. Sign-in language selection and saved preference cover English, Dari and Pashto; full workspace localization and RTL review remain. Five prototype workspaces remain visible; target complete domain behavior is scheduled by the specification.
- Stack: Node 24, npm lockfiles, Express 5, React/Vite, Expo SDK 57, Node SQLite. Local API port 4000, web port 5173.
- Checks: `npm ci && npm test && npm run build:web`; mobile `cd mobile && npm ci && EXPO_OFFLINE=1 npx expo export --platform android`. CI workflow runs both checks. API tests cover temporary-password denial, change, reset revocation, locale preference and module isolation.
- Demo-only seed is local/synthetic. Do not use the seeded password with real personnel or customer data. SQLite files are ignored by Git.
- Online prerequisites: persistent hosted relational database, HTTPS API, web URL, Expo EAS preview build, EAS project link, environment values, cross-platform role denial and assigned-update checks. No live release is verified yet. Phase 2 remains gated on completion of these checks.
- Decisions pending: hosting project ownership and whether a suitable persistent PostgreSQL service already exists; use no paid service without a clear cost decision. A PostgreSQL migration is required before hosted multi-user writes.
- Next step: integrate the verified source into remote main, inspect CI, then configure persistent database/API/web/mobile review services and test the full journey.
