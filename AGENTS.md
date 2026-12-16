# oxolotl

Read `north-star.md` before any work here: the whole of oxolotl on one page, with the lines that
hold everywhere. Only the user changes it. When your work contradicts it, tell the user first.

## Technology neutrality

Nothing in oxolotl depends on a product, vendor or tool. The domain model, `src/logic/`, every
`*.contract/` and `*.model/`, every requirement and every rule name capabilities. A brand appears
only in the code that binds it (Host, or an implementation folder `<name>.<brand>/`, which also
names the products it maps, such as the agents `runner.orca` starts) and in the docs of that
binding (`docs/components.md`, the facts file of its adapter).

- A requirement states the capability; when it needs a product, it names the product as the
  capability's first adapter.
- Orca is the plugin's host platform and the first runner: plugin and runner requirements name
  it, the code binds it in Host and `runner.orca` behind `runner.contract`.
- Your own workflow (harness, skills, design tools) stays out of the product: a draft is a file
  the user provides, not a command of oxolotl.

`test/architecture/neutrality.test.ts` checks `src/` and `docs/domain-model.md`; add a vendor to
`vendorBrands` in `test/architecture/brands.ts` before its first adapter.

## Host listings

Each host's listing (its catalog page and the manifest or README text the catalog shows)
describes what oxolotl does on that host. Where a text names several hosts, such as the
README, it lists them side by side as plain facts, without ranking or comparing them.

## Axolotl

A change to the CLI, a skill, a view or how they work together keeps the axolotl principles of
`north-star.md`, the operator among them: it removes concepts and steps, or keeps their number.

## Gates

Before committing changes to application code, tests, or files used to run, build, test, or
package oxolotl, run `npm run verify` and require it to pass.

Tests live under `test/`, not inside a component folder: the architecture test reads a test inside
a contract or model as part of it and reports its `vitest` import.

After publication, write new work items under `reqs/` in English and keep existing items in German.

## Skills

Agents in this repo read copies of `skills/` in `.claude/skills/` and `.agents/skills/`. After
changing a file under `skills/`, refresh the copies from the Git root with
`npm run build && node dist/host/cli/main.js init`; without flags it keeps every setting. The built
CLI writes hook commands by name; run from `src/`, it writes this computer's paths into the
tracked hook files.

## Possibilities

`skills/oxo-operator/possibilities.md` tells users and the operator what oxolotl can do for them.
A change that adds, changes or removes something a user can ask for, or a difference between hosts,
updates it in the same commit. `test/skills/possibilities.test.ts` checks its events and hook examples.

## Agents

Claude Code and Codex both work in this repo, interactively and in runs, on oxolotl itself too.
Write every instruction for agents where both read it: `AGENTS.md`, `.claude/rules/` and
`skills/`. `CLAUDE.md`, `.claude/settings.json` and `.codex/` hold only the wiring of one
agent.

## Orca worker questions

When a worker asks a question that the user must answer, first reply to the worker with
`orchestration reply`: "Wait, the answer follows." Then ask the user, then reply with the answer.
Orca treats the question as unanswered otherwise, and the worker continues without it. Delete this
section when https://github.com/stablyai/orca/issues/49273 is fixed.

## Rules

`.claude/rules/` holds the rules for particular files; each names the files it governs in
`paths:`. Claude Code loads a matching rule by itself. Every other agent reads it: before you read
or change a file, read every rule whose `paths:` match it.

<!-- oxo init -->
## Project workflow

- Before changing project direction or design, read the Markdown file with `kind: north-star` in the Git root or the `docs` folder set in `.oxolotl/oxolotl.json`, if present.
- Read the rule package files listed in `rules` in `.oxolotl/oxolotl.json`.
- Before editing files, read the repository rules that apply to them and `principles` in `.oxolotl/oxolotl.json`.
- For work items and runs, use the `oxolotl` skill and `oxo`.
- Before committing, run every command under `verify` in `.oxolotl/oxolotl.json` from the project root.
<!-- /oxo init -->
