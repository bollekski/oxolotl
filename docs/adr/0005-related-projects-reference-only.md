---
category: architecture
---

# takt and codeably are reference only

oxolotl does not build on takt or codeably. Both serve as a source of ideas
(`docs/related-projects.md`); neither is a runtime dependency or an execution layer.

## Options considered

- **Reference only** (chosen). What sets oxolotl apart is Orca-native UI, tree and map, stages
  1 to 6 and the customer process; none of that comes from either project.
- **takt as the execution layer instead of Orca's coordinator.** Might save work, but weighing
  that would delay the first release, and it would add a second runtime next to Orca.

## Consequences

- No code is copied from either; oxolotl takes ideas and writes its own code.
