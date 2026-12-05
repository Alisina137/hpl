# A07 — Localization acceptance

Automated tests validate dictionary coverage, Kabul display, Solar Hijri conversion and leap-date rejection, canonical values, translated common errors and localized PDF structure. Real browser font shaping and device behavior are not established by unit tests.

## Run locally
Pull main. Start npm run dev:web and use http://127.0.0.1:5173. Use fictitious accounts/records, never real personnel credentials in screenshots or exported PDF samples.

- Sign in with each role in English, Dari and Pashto. Check persistence after reload, sign-out and sign-in.
- Verify sidebar, breadcrumb, tabs, search, tables, dialogs, loading skeletons and empty states. Tab/Shift+Tab, Enter, Escape and screen reader labels must work; no clipping at mobile width or 200% browser zoom.
- Create a test record with a Gregorian date, switch to Dari/Pashto, verify matching Afghan Solar Hijri display. Edit with ۱۴۰۵/۰۹/۱۴ and verify API/CSV 2026-12-05. Try invalid date ۱۴۰۵/۰۷/۳۱; submission must be blocked. Clear optional date and reset filter; verify no stale value is submitted.
- Verify all five workspace status options, record detail/history, import/export, account management, audit/date filters and profile security in each language. CSV headers and raw values remain canonical. Unknown server diagnostics remain readable.
- Generate sample employee and manager PDFs in all three languages. Check RTL shaping, page breaks, five light-blue credential rows, exact credentials, instructions, dates, and English email/ID direction. Do not share confidential files.
- Verify actual Android device with compatible preview update, including RTL row order, fonts, login and password visibility, record detail/history and profile settings.

## Closure
Implementation is not manual sign-off. Record any untranslated text or layout issue, exact role/locale/route and device. A07 and A08 device acceptance carry into Phase 5B/5D. Native date input fallback is Gregorian and explicitly marked. Netlify and Play Store publishing remain separately authorized.
