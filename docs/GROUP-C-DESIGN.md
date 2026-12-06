# Group C — Phases 18–20
Baseline Group B b184680. Existing brand, locale fonts, role routes and API preserved.
18: align web control/card tokens and mobile search/input/card metrics; shared responsive page gutter and text line-height tokens.
19: wrapping filter/header controls, one-column narrow record forms, RTL active navigation accent and logical count spacing, readable table cells and high-contrast fallback. Browser acceptance extends 320px modal and Pashto checks.
20: tablet-constrained login and navigation, responsive route padding, narrow/large-text tab height without shrinking labels. Keep existing 56dp conservative Android clearance and keyboard handling (native WindowInsets requires approved APK change). Existing reduced-motion and skeleton paths retained.
No schema, dependencies, icons or native runtime changes. Existing font size compacting preserved. Automated tests and Android bundle must pass; physical device safe-area and keyboard acceptance, visual inspection and OTA publication require operator verification. Targeted refinements, not a wholesale redesign of every screen.
