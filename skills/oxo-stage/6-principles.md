# Stage 6: Principles, gates and rule packages

- **Read:** the project settings, the files listed in `rules`, other existing rules, the
  available build, lint and test commands, and the [packages](packages/).
- **Existing checks:** in an [adopted project](project-records.md#adopted-project), start with
  the team's required checks. Reuse root commands, including scripts that select affected
  services. Name each required check that only CI runs: the run's branch meets it after the
  merge, so the merge stays human.
- **Ask:** which packages the user wants to adopt. Offer [fail-loud](packages/fail-loud.md)
  at every size, [clean-code](packages/clean-code.md) from `m`, and
  [architecture](packages/architecture.md) from `l`. Without a size, offer all three and
  explain that sizing narrows the offer. The user can deselect each package.
- **From size `m` or risk `medium`:** ask in the same bundle what every change must satisfy.
  Turn each automatable check available locally into a named command that runs from the project root and each
  judgement that needs review into a principle. Show what the packages already cover and
  which principles the project needs if the user deselects a package. Agree on at least one
  principle and one gate. A check from a software-design skill can be a gate here when its
  tool ships with the project.
- **Write:** each chosen package under the `rules` subfolder of the documentation folder by
  default. When a file already exists at its path, show the difference and keep the user's
  version unless they accept the package text. Write the adopted paths relative to the Git root
  into `rules` in `.oxolotl/oxolotl.json`, with `[]` when every package was deselected.
  Write the approved project principles and named commands into `principles` and `verify`.
