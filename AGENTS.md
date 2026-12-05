# oxolotl

what it is: `north-star.md`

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

## Axolotl

A change to the CLI, a skill, a view or how they work together keeps the axolotl principles of
`north-star.md`, the operator among them: it removes concepts and steps, or keeps their number.

## Gates

Before committing changes to application code, tests, or files used to run, build, test, or
package oxolotl, run `npm run verify` and require it to pass.

Tests live under `test/`, not inside a component folder: the architecture test reads a test inside
a contract or model as part of it and reports its `vitest` import.

After publication, write new work items under `reqs/` in English and keep existing items in German.

## Rules

`.claude/rules/` holds the rules for particular files; each names the files it governs in
`paths:`. Read every rule whose `paths:` match a file you read or change.
