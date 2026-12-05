# Interview demonstration (8–12 minutes)

Use npm run demo:local, a clean local fixture, and an Android device/emulator connected to that API. No real candidate, customer or employee data. Confirm web and mobile use the same environment before starting.

| Time | Demonstrate | Expected outcome |
|---|---|---|
| 0:00–1:00 | Admin login and organization overview | Five department cards; role-scoped navigation |
| 1:00–2:00 | Operations, Logistics, Recruitment, Inventory, Support | Domain fields/statuses, search, filters, skeleton loading |
| 2:00–4:00 | Logistics import demo/samples/logistics.csv | Preview 2 inserted, 1 superseded, 1 rejected on clean fixture; confirm and repeat, no duplicate |
| 4:00–5:00 | Create Logistics manager in Team access, show confidential PDF without exposing credentials | First-login change; manager restricted to Logistics |
| 5:00–7:00 | Manager assigns sample delivery to Logistics employee, employee logs into mobile, updates Pending to In transit and adds note | Manager refresh shows status/note and audit history |
| 7:00–8:00 | Wrong field login and cross-module denial, then deactivation of a disposable employee | Server denies access; active assignments released; session invalidated |
| 8:00–9:00 | Switch English/Dari/Pashto, date field and mixed ID/email | RTL/LTR and localized dates; CSV stays canonical |
| 9:00–10:00 | Export filtered records, review audit history and CI | Traceable changes; reproducible tests |

For a second run, choose fresh fictitious IDs or explain existing rows; never delete a live database. Keep backup screenshots only of fictitious data. If device connectivity fails, demonstrate the web/API workflow and explicitly say native verification is pending. Do not claim production readiness, Play Store availability or hosted backup completion.

Technical discussion: API authority rather than field selector, versioned mutations, atomic CSV confirmation and idempotency keys, role privacy, bilingual/RTL handling, SQLite vs PostgreSQL, isolated 5,000-record benchmark. Explain process-local rate limiting, memory-only stale reads and backup gates.
