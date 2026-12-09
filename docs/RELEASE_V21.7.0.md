# V21.7.0 · Professional Scouting Engine — access and drafting

Based on V21.6.0 (including both V21.5.0 CI hotfixes). This is an incremental professional-scoring release, not a claim of complete DV4 parity. The native contact/rally writer, tactical catalogs, linked editor, match controls, score, durable journal, CAS, Live and Delay capture are preserved.

## Use

- **Importar DVW** next to Nuevo scouting (active match, empty match and legacy workspace): opens the existing protected exchange and the file chooser directly. Choose the analyzed side/date, prepare and confirm the native import as before. No data are changed until confirmation in the existing importer.
- **YouTube** in scouting video actions: paste a watch, youtu.be, shorts, live or embed video link (or an 11-character video ID). The native YouTube iframe player remains the only player; invalid hosts and playlist-only links are rejected. The original source selector is given the missing ID expected by the existing cockpit relocation. Owner-disabled embedding/private/deleted videos and network/API errors remain external limitations. URL time offsets are not imported.
- **Códigos Pro+** in the video actions and direct-code label: preview full codes or compounds and configure skill, ball type and rating defaults. The parser and contextual validator are the existing native implementations; the preview cannot add contacts or points. Click Pasar a la entrada de scouting, then Añadir/Enter in the actual console. Existing shorthand and extended/catalog/compound strings remain intact unless the short head is explicitly completed.
- The optional abbreviation toggle applies on Enter/Añadir in the two native input fields, only for the current browser session and selected club. It is off by default. Example (A/H/+ defaults): `7#` becomes `*07AH#`; `a5SQ` becomes `a05SQ+`. Defaults are shown in the console, not inferred from match history. Existing keyboard preferences and macros are not overwritten. Points remain manual.

The native YouTube loader now discards stale asynchronous callbacks when the source, team or match changes, rejects spoofed YouTube hostnames, and permits retry after a load failure. The code console and direct entry buttons are part of the Vite application; no modifications to raw standalone legacy deployment are required.

## Checks

- 54 targeted Node tests: pro draft, native compound, attack catalogs, setter calls, keyboard, rally/context verification, DVW regressions and native DVW imports.
- TypeScript typecheck and all `prebuild` checks (repository, architecture, feature ownership, assets, generated compatibility, source budget) passed.
- Historical inline extraction digest preserved by reversing the single authorized video loader revision in the audit.
- Isolated Chromium DOM test with real match workspace fragment and simulated native bridges: DVW chooser, YouTube URL rejection/dispatch, compound preview, native draft handoff, opt-in Enter, compound preservation. This is not a full application browser test.
- Actual Vite compilation and full browser/YouTube network/Supabase/device test require the published environment. No claim of statistical equivalence or completed DV4 parity. Existing compound mapping remains unchanged; customizable correlations, complete DV4 extensions and statistical parity are future work.

## Installation

Copy the entire contents of the SOLO_CAMBIOS archive into the existing local V21.6.0 repository (merge folders, replace files). No deletion required. Commit to main, push, confirm GitHub Actions green and reload the deployed app. Verify direct DVW import, YouTube playback using a public embeddable match, code preview/optional abbreviation and then camera/Live/Delay. The complete archive includes all previous source files; no third-party archives, dependencies or actual club data are included.
