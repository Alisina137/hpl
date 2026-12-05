# Phase 3 acceptance — A04

Use a dedicated test account and test records; do not upload sensitive production data. All automated acceptance fixtures use isolated SQLite, pg-mem, or a disposable CI PostgreSQL service. The hosted Neon database is not a fixture target.

| Requirement | Verification |
|---|---|
| All five departments | A04 creates existing and new records, validates a repeated key, malformed and invalid row, confirms exact counts, reimports unchanged, downloads and revalidates import-compatible CSV. |
| No mutation before confirmation | Read existing records and versions after preview and failed header validation. |
| UTF-8 and quoted fields | Dari/Pashto, embedded quotes, commas and multiline field tested. |
| File bounds | Empty/headers-only, malformed syntax, over 500 KB, over 1000 rows rejected; exactly 1000 rows accepted by preview. |
| Duplicate confirmation | Same job produces one history item, identical saved result. |
| Concurrent key collision | Separate jobs race for one key; loser returns 409, no partial inserted row or job. Tested via concurrent HTTP in SQLite and isolated PostgreSQL; emulator sequential only. |
| Permissions | Active employee denied preview/history/export; earlier integration suite covers cross-module isolation. |
| Export | Preview, filtered full report, import columns, archive scope, spreadsheet-safe cells, BOM and audited generation. |

## Hosted manual acceptance

1. Wait for main CI checks and Render/Netlify deploys to succeed, open the web app and hard-refresh.
2. Sign in as admin/manager. In each department, download a sample CSV, change external ID to a unique test value, preview and verify no record was created until confirmation.
3. Confirm and inspect History; reimport the same file and verify unchanged count. Try a missing/unknown header, invalid row, duplicate external ID and archived ID; verify expected rejection.
4. Export the test records using current filters, inspect UTF-8 in Excel, verify Recent exports. Check the import-compatible output via preview only. Archive test records when finished; do not delete existing data.
5. Sign in as employee and confirm import/export is unavailable. Check manager cannot access another department.
6. Report any discrepancy and complete Phase 2 mobile/device checks separately.

Phase 3 implementation is not formally accepted until automated checks and hosted manual acceptance are confirmed. The conservative serial reservation prevents transfers of an existing serial to a different external ID in a single import; exports neutralize formula-like values and are not lossless backups. Full translations and dedicated record deep links remain outstanding.
