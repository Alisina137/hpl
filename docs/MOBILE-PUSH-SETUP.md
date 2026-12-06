# Phase 6J push setup

In-app notifications require the migration 009 and updated API only. Push delivery is optional and disabled unless both Render variables `HPL_PUSH_ENABLED=true` and `HPL_EXPO_ACCESS_TOKEN` are configured. Never store secrets in GitHub source.

1. In Firebase register Android package `com.fieldopssuite.demo` and obtain its `google-services.json` client config. Set EAS preview file environment variable `GOOGLE_SERVICES_JSON` to that file. Configure FCM V1 credentials in the existing EAS project (Expo dashboard or `eas credentials -p android`).
2. Set an Expo access token for push security in Render as a secret environment variable, and enable enhanced push security for the Expo project. Enable the worker only after credentials are in place.
3. Build new Android APK (runtime 1.3.0); install and sign in. Open Notifications, enable push and approve Android permission. Registration is bound to the active session; existing items are baselined, not replayed as push.
4. From another authorized account assign a new record or change its status. Verify in-app alert, unread count, mark read and generic Android push; test due dates, archive/reassignment, opt-out, session expiry and sign-out. Push payload contains no record data. If logout happens offline, the server session may remain active until expiration; any queued remote alert is generic. Disable push online before using a shared device.
5. Check delivery tickets and receipt handling in a live deployment. Provider outages and the at-most-once claim can miss pushes; in-app is authoritative. Worker requires running API, no guaranteed delivery time. See https://docs.expo.dev/push-notifications/push-notifications-setup/ and https://docs.expo.dev/push-notifications/fcm-credentials/.

## Phase 7A grouping
Create-and-assign generates one notification card (new assignment for employee), but retains both audit entries. Combined edits use one card per operation; separate actions and deadlines remain independent. Previously read or seen member keys are honored. Legacy events use a conservative same-timestamp adjacent-event heuristic. Use runtime 1.4.1 and the preview OTA workflow after backend deployment. Push messages remain generic and may batch multiple new cards into a single OS notification. Actual device delivery still requires acceptance.
