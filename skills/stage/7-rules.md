# Stage 7: Rule packages

A rule package is a ready-made set of coding rules that holds in any technology. Stage 6 records
the rules particular to this project; this stage adopts the general ones.

- **Read:** `size`, `principles` and `rules` in `.oxolotl/oxolotl.json`, the rule files `rules`
  lists, and the packages in [packages/](packages/).
- **Ask:** which packages to adopt. Offer the packages for the project's size, each with one
  sentence on what it demands:
  - every size: [fail-loud](packages/fail-loud.md)
  - `m` and larger, in addition: [clean-code](packages/clean-code.md)
  - `l` and larger, in addition: [architecture](packages/architecture.md)

  Without a `size`, offer all three and say that the sizing (stage 2) would narrow the offer.
  Name the packages that overlap a principle. The user deselects each package individually,
  every one of them included; for each deselected package, show which principles the project then
  needs in its place. Reflect the selection in the bundle and include any changes to the
  principles in the approval.
- **Write:** each chosen package as `docs/rules/<package>.md`; where that file exists, show the
  difference and keep the user's version unless they accept the package text. Then `rules` in
  `.oxolotl/oxolotl.json`: the list of the rule files' repository-relative paths, `[]` when the
  user deselected every package. Write any approved changes to `principles` with that selection.
