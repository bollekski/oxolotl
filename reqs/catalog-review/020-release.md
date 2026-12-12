---
type: story
blocked_by: [catalog-review/010-skill-consent, exchangeable-runner, portable-views]
---
# Release the reviewed fixes and report them in Orca's review issue

## Goal
Orca's plugin directory re-scans a new version that carries the fixes of its review and lists
oxolotl.

## Context
- Review: https://github.com/bollekski/oxolotl/issues/1. The directory indexer re-scans on a new
  version tag.
- Waits for the herdr work, since `main` carries it (decision of the user, 2026-12-08).
- The tag's commit must carry `build/editor.ts` built from that commit's sources
  (`docs/orca-facts.md`, "Panels"; story `release-1/050-publish/040-catalog-entry`).
- Carries the gallery check of `portable-views/140-mod-gallery`, which needs this release
  (decision of the user, 2026-12-12). The npm package must carry the herdr pane, since the
  gallery's recipe installs oxolotl from npm.
- Write the issue comment in the voice the user approved for the first reply: first person,
  friendly, short.

## Acceptance criteria
- [x] A version tag after `v0.1.2` exists, its commit carries the fixes and a `build/editor.ts` built from its sources
  - evidence: Tag v0.2.0 points at a09c132: main 8aa797e plus build/editor.ts built by scripts/publish-catalog.sh; npm carries oxolotl@0.2.0 from the Publish to npm workflow.
- [x] The issue has a comment that names, per finding, the commit and the files that fix it
  - evidence: Comment https://github.com/bollekski/oxolotl/issues/1#issuecomment-7638858319 names commit and files per finding.
- [x] The plugin directory shows the new version, or the issue names what still blocks it
  - evidence: https://orca.dev/plugins/bollekski/oxolotl lists v0.2.0 (softwareVersion 0.2.0, a09c132), checked 2026-12-12.
- [ ] After the user set the topic `herdr-mod`, `herdr.dev/mods/<owner>/oxolotl` shows the mod with its preview
  - unmet: GitHub lists herdr-mod, but https://herdr.dev/mods/bollekski/oxolotl returns the Herdr home page without an oxolotl preview (2026-12-12). See catalog-review/bugs/herdr-gallery-skips-oxolotl.
