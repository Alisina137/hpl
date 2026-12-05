# Phase 5C1 — Security and connection recovery

## Runtime defaults
- Login: at most eight attempts per normalized email + observed IP per 15 minutes; a successful login clears that account bucket. 120 total attempts per observed IP per 15 minutes. Password change: ten attempts per authenticated account + observed IP, cleared on success. 429 includes Retry-After.
- Counters are bounded and in memory. They are not distributed, do not persist through restart and are not sufficient for large-scale abuse prevention. No raw credentials or email addresses are retained by the limiter.
- TRUST_PROXY_HOPS defaults to 0 (do not trust client forwarding headers). Behind a shared reverse proxy, users can share an observed IP. Only set to 1 after checking exactly one trusted proxy hop and header rewriting; do not enable blindly.
- FIELDOPS_ALLOWED_ORIGINS optionally replaces the exact default list: http://localhost:5173, http://127.0.0.1:5173, https://ali137-hpl-review.netlify.app, https://hpl-review.onrender.com. Native and command-line requests without Origin still require normal authorization. CORS is not authentication.
- Production refuses SEED_DEMO=true and does not seed SQLite/pg-mem demo accounts by default. Existing accounts are untouched: rotate or remove demonstration accounts by approved process before real production use.
- API responses no-store; error logs omit full SQL errors and request contents. Password comparison remains bcrypt; successful login revalidates the account inside its transaction. Existing session lifetime remains seven days.

## Client recovery
- 30-second request timeout includes JSON or binary response reading; no automatic POST/PATCH retry. A timed-out mutation may have completed on the server; reconnect, reload the current record and verify before retrying.
- Restore transient failures retain saved token and offer retry or sign-out. Confirmed HTTP 401 clears local session and in-memory data. Logout while offline clears local data but cannot guarantee server revocation; other-session revocation is available when reconnected.
- Keep last successful list in memory with timestamp after a failed refresh. Block stale list edits; reopen record from server. Mobile does not persist offline record data or queue writes. Connection errors during a form keep the draft until explicit discard/reload.
- Search is debounced by 300ms. Empty filters no longer use redundant LIKE and status clauses.

## Verification
Use fictitious data. Exercise failed login, rate limit 429 and recovery, allowed/disallowed CORS, wrong password types, expired sessions, disconnect on startup, disconnect mid-update, retry without duplicate writes, CSV download error and re-login. Run npm test and npm run build:web, plus mobile bundle and browser checks in CI.

## Remaining Phase 5C2
Measure list latency on isolated 5,000-record fixture; implement any evidence-based index/query improvements. Review session cleanup and CSV report retention without deleting hosted records without approval. Verify deployment proxy topology, backup encryption, recovery drill and actual Android network behavior. Production security sign-off is separate from these MVP controls.

Phase 5C2 implementation and operational limits are documented in [PHASE-5C-DATA-PROTECTION.md](PHASE-5C-DATA-PROTECTION.md).
