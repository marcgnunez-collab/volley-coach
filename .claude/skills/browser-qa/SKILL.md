---
name: browser-qa
description: "Check a changed screen in a real browser: console errors, interactions, layout on phone, tablet and computer, and basic accessibility. Use before opening a PR that changes screens, or when asked to check how the app looks or works."
metadata:
  origin: ECC
---

# Browser QA — Automated Visual Testing & Interaction

## How It Works

Build with `npm run build` and test `dist/` on a local server. `tests/e2e/chromium.cjs` has `serve` and `launch`, which already block every external request. Playwright is fine for one-off screenshots when it is installed; do not add it to the repository.

### Safety first — blast radius (run read-only by default)

Use only the local build with made-up matches and players. Never sign in to the club's account, and never create, change or delete anything in the published app or in Supabase. Opening the published page to look at it is fine.

### Phase 1: Smoke Test
```
1. Open the screen that changed
2. Check for console errors and uncaught exceptions
3. Verify no missing local files (blocked external requests are expected)
4. Screenshot on computer and phone
```

### Phase 2: Interaction Test
```
1. Use every control that changed, with real mouse, touch or keyboard input
2. Try valid data, invalid data and an empty state
3. Check the result on screen and that it survives a reload
4. Go through the user journey that contains the change
```

### Phase 3: Layout
```
1. Screenshot at 375px, 768px and 1440px wide, and look at each image
2. Flag overflow, covered or cut-off controls, and missing elements
3. Compare with the same screen before the change when it should look the same
   — nothing to compare with ⇒ say so, never a silent PASS
```

### Phase 4: Accessibility
```
1. Check contrast, labels and touch size on what changed
2. Move through it with the keyboard: order, visible focus, Escape closes dialogs
```

## Result

Report what was checked, what failed and what could not be checked, with the screenshots that matter. Fix what the change broke and repeat only that check. A problem that was there before is mentioned, not fixed in passing.

A behaviour worth protecting gets a test in `tests/e2e/`, written like the ones already there and added to `test:e2e` in `package.json`.
