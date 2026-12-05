# FieldOps Suite — Expo Update (Android preview)

Repository preparation sets the existing preview build channel and environment to `preview`, adds a local configuration validator, and adds a publish command. It does not create a second Expo project or change the existing Android package/signing identity.

## One-time authenticated setup

From `mobile` in the existing checkout, with the local EAS project link preserved:

1. `npm ci`
2. `eas project:info` — verify alisina137/fieldops-suite, not a new project.
3. `npx expo install expo-updates` — use the installed SDK's compatible version and generated lockfile.
4. `eas update:configure --platform android`
5. `npm run configure:updates` — validates project ID, package name and URL, preserves existing config, preserves the Android appVersion runtime override and launch checks.
6. `eas env:set --name EXPO_PUBLIC_API_URL --value https://hpl-review.onrender.com --environment preview --visibility plaintext` — if the variable already exists, verify its value or update it. Expo SDK 55+ updates require an EAS environment; build-profile env alone is insufficient.
7. `npx expo config --type public` — inspect updates URL, existing project ID, Android package and runtime policy.
8. Review and commit app.json, eas.json, package.json and package-lock.json to main; do not commit credentials, local env files or keystores.
9. `eas build --platform android --profile preview` — use existing Android signing credentials, then install the generated APK over the old one.

## Subsequent compatible releases

Pull main and install dependencies, then from mobile run:

```
npm run update:preview -- --message "Describe the change"
```

Verify the update group, runtime and channel in the Expo dashboard. Open the installed app online and allow the download; a later full restart normally activates the update. Cached content remains available when no update can be fetched. Test a harmless UI-only change before relying on the release flow. The first APK with expo-updates is mandatory; builds without it cannot receive these updates.

Do not publish before CI passes and backend compatibility is confirmed. Native module changes, permissions or Expo SDK upgrades require a new compatible APK and a deliberately incremented Android runtime/app version. Android currently uses appVersion (1.0.0), so a fingerprint change alone does not protect against incompatible OTA updates. No automatic publishing from GitHub is enabled by this configuration. Publish explicitly after the approved phase/release. No project token is stored in Git.

References: https://docs.expo.dev/eas-update/getting-started/ and https://docs.expo.dev/eas-update/runtime-versions/ and https://docs.expo.dev/eas/environment-variables/usage/.
