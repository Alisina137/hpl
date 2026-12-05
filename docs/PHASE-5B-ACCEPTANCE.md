# Phase 5B UI/UX acceptance

- Test widths 1440, 1024, 768, 390, 320 and 200% zoom in all three languages. Desktop sidebar stays independent; smaller viewport drawer opens from correct logical edge, includes sign-out, closes after navigation or Escape and returns focus.
- Keyboard: skip to main, choose workspace, focus scrollable records table, create/edit, open detail, cycle Tab and Shift+Tab, close via Escape. Background must not accept focus or pointer interaction while a dialog is open. Test unsaved-change confirmation and focus return. Profile and team management use same interaction pattern.
- Check all five workspace lists and transfer/history layouts, narrow labels, long user data, mixed IDs, date fields, skeleton shape, no whole-page horizontal scroll. Verify buttons are comfortably tappable, focus visible, text legible.
- On Android verify touch targets, selected navigation/status accessibility state, native record modal Back and dirty close, profile forms, hardware keyboard and screen reader. Confirm no inaccessible background while modal is open.
- Turn on reduced motion: loading placeholders remain recognizable, reveal and pulse motion stop. Manual WCAG contrast/screen reader and actual device testing required before release.
- Use fictitious accounts and records. Never use hosted production data for automated fixtures. No Netlify/Play Store release without explicit authorization.

## Automated browser regression
CI runs `scripts/browser-accessibility.mjs` in isolated Chromium using mocked API responses and no external network requests. Verifies desktop navigation, compact drawer, focus isolation/return, RTL placement, localized date validity and 320px page overflow. Playwright is installed only in the CI job, not as an app dependency. This is a narrow regression test, not a full accessibility audit.
