---
name: stage-rules
description: Offer rule packages by project size and record the chosen ones for stage 7.
disable-model-invocation: true
---

# Rule packages

A rule package is a ready-made set of coding rules that holds in any technology. Stage 6
records the rules particular to this project; this stage adopts the general ones.

1. Work from the Git root. Read `size`, `principles` and `rules` in `.oxolotl/oxolotl.json`,
   the rule files `rules` lists, and the packages in [packages/](packages/).
2. Offer the packages for the project's size, each with one sentence on what it demands:
   - every size: [fail-loud](packages/fail-loud.md)
   - `m` and larger, in addition: [clean-code](packages/clean-code.md)
   - `l` and larger, in addition: [architecture](packages/architecture.md)

   Without a `size`, offer all three and say that the sizing (stage 2) would narrow the
   offer. Name the packages that overlap a principle. The user deselects each package
   individually, every one of them included.
3. Show the files to write and the resulting `rules` list. Ask for explicit approval and wait.
   Then copy each chosen package to `docs/rules/<package>.md`; where that file already exists,
   show the difference and keep the user's version unless they accept the package text. Write
   `rules` in `.oxolotl/oxolotl.json` as the list of the rule files' repository-relative paths,
   `[]` when the user deselected every package, preserving the other settings.
4. Report the saved rules and close the stage with [the next step](../setup/next-step.md).
