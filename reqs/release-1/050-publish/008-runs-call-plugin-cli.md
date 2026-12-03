---
type: story
blocked_by: [release-1/050-publish/006-spike-orca-runtime, release-1/050-publish/007-cli-from-sources]
review: required
built: 783d72c53e480e1f30b2ce20f108d98919786f97
verified: dcc3f2087d29b7aa54a55c7b3b495d23f5f917c9 claude
---
# Runs rufen die CLI aus dem Plugin

## Goal
Ein Run, den das Plugin startet, läuft ohne installierte CLI: Coordinator und Worker rufen die CLI aus dem Plugin-Ordner mit Orcas Laufzeit auf.

## Context
Changes: `src/logic/pipeline/plan.ts`, `src/logic/pipeline/coordinator-brief.ts`, `src/host/plugin-worker/main.ts`, `src/host/plugin-worker/run.ts`, `src/host/cli/run.ts`, Tests unter `test/logic/pipeline/`, `docs/components.md`

- Heute schreiben die Briefs `${cliName} built …`, `${cliName} run advance …` und weitere Befehle (`plan.ts`, `coordinator-brief.ts`). `cliName` kommt aus `src/cross-cutting/product.model/`.
- Logic bleibt technologieneutral (`AGENTS.md`): Den Befehl, der die CLI aufruft, gibt der Host vor. Ein Run, den `oxo run start` startet, ruft weiter `oxo` auf.
- Binary, Umgebungsvariable und Plugin-Ordner stehen nach Story `006` in `docs/orca-facts.md`. Ein Pfad kann Leerzeichen enthalten und steht deshalb in Anführungszeichen.

## Acceptance criteria
- [x] Jeder Brief eines Runs, den das Plugin startet, ruft die CLI über Orcas Laufzeit und den Plugin-Ordner auf, in Anführungszeichen
  - evidence: `src/host/plugin-worker/main.ts` hands `pluginCli()` = `sourceInvocation(process.execPath, cliMainUrl)` to `createRuns` and `createSessions`; every `briefOf`/coordinator brief takes `cli` (`plan.ts`, `advance.ts`, `sessions.ts`, `start.ts`). `test/cli/invocation.test.ts` shows both paths in double quotes; `test/logic/run-start.test.ts` and `run-advance.test.ts` find the plugin command in build, verify, todo, coordinator and fix briefs and no bare `oxo`. `ELECTRON_RUN_AS_NODE=1 "/opt/Orca/orca-ide" "$PWD/src/host/cli/main.ts" check --json` with `PATH=/usr/bin:/bin` answered `schemaVersion: 1`.
- [x] Ein Run, den `oxo run start` startet, ruft weiter `oxo` auf
  - evidence: `src/host/cli/main.ts` passes `ownInvocation()`; built with `tsc -p tsconfig.build.json` into a scratch folder, `ownInvocation()` of the `.js` module returned `"oxo"`.
- [x] In einer Umgebung ohne `oxo` auf dem `PATH` bringt ein vom Plugin gestarteter Run eine Wegwerf-Story bis `verified`
  - evidence: Orca plugin local.oxolotl started Haiku no-op run run_4bc0bc810c67 via runs.start with the deployed coordinator fix 85d243d. Build and verify both completed. Both used PATH=/usr/bin:/bin, checked that command -v oxo failed, and invoked the plugin CLI with Orca's runtime. The fixture recorded built 5cc191525ce857cf624aa998b417b725cf286c2d and verified 21da6c24f18e0c02da1df40ce5b2cdf0f0c249d7; the verification record is committed at d07d7f0.
- [x] `npm run verify` läuft grün
  - evidence: `npm run verify` on 18bc84d: tsc clean, biome without findings, vitest 62 files / 781 tests passed.

## Nicht Teil davon
- Skill und Read-Hook für einzelne Agent-Sessions: Sie bleiben beim npm-Paket.
- Installation aus dem Katalog (`040-catalog-entry`).
