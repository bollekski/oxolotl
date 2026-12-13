---
type: bug
built: 6acfad8c16898c0670b1e4baa7d590447e264b25
---
# herdr's mod gallery does not list oxolotl

## Goal
`herdr.dev/mods/bollekski/oxolotl` shows oxolotl's mod with its preview, as
`catalog-review/020-release` expects.

## Context
- Measured 2026-12-12: the repository carries the topic `herdr-mod` for about 10 hours (user).
  `origin/main` holds `RECIPE.md`, `preview.png` (1000×625) and `mods/oxolotl/` (`main.js`,
  `mod.json`, `texts.js`) at the root. herdr.dev/mods lists about 1500 mods, oxolotl not among
  them; `herdr.dev/mods/bollekski/oxolotl` answers with the home page. The docs promise a listing
  "within the hour" (`docs/herdr-facts.md`, "Publishing a mod").
- Suspicion, not measured: `mods/oxolotl/mod.json` holds only `{"place": "none"}` and the folder
  is a note rather than a working mod; the gallery may skip such an entry. A listed entry for
  comparison: `ezjones/repodash`, folder `herdr-app/` with `RECIPE.md`, `preview.png`,
  `keys.json` and `mods/repodash/` with `mod.json`, `main.js` and `icon.svg`.
- Find the gallery's rule first (herdr-app's `defaults/AGENTS.md`, the gallery's source if public,
  comparison with listed entries) and record it in `docs/herdr-facts.md`.

## Acceptance criteria
- [x] `docs/herdr-facts.md` names why the gallery skipped oxolotl, measured
  - evidence: docs/herdr-facts.md, Publishing a mod (2026-12-13): the live index admits oxolotl and serves its PNG, but the published gallery HTML omits it; running gallery-cards.js against both yields the card with a preview and an empty detail-page link.
- [ ] `herdr.dev/mods/bollekski/oxolotl` shows the mod with its preview
