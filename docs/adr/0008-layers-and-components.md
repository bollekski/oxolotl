---
category: architecture
---

# Layers and components

The code is cut into components with a contract and an implementation each, in the layers Host,
Logic, Data and CrossCutting; references point downwards, to CrossCutting, or sideways within a
layer as long as no cycle forms. The cut
follows the domain model:

- **Host:** `host/cli`, `host/plugin-worker`, `host/plugin-ui`, later one read hook per agent.
  Each of the first two has its own composition root; what both wire alike lies in
  `host/composition`, the one other place that may import implementations.
- **Logic:** `work` (derived dimensions, `check`, frontier), `pipeline` (plan and advance a
  run), `runner.orca` (Orca's coordinator, runs, tasks, roles to Orca agents).
- **Data:** `work-store.markdown`, `document-store.markdown`, `project-settings.json`.
- **CrossCutting:** `product.model`, the product name and the paths derived from it (`docs/components.md`, "Product name");
  nothing else until every layer needs the same thing.

Orca is a foreign service and is therefore bound in Logic, not Data. ProjectContext and pipeline
definitions are the project's own data and belong to Data.

## Side references

A component may reference another component of its own layer, in every layer, as long as the
references between components of one layer form no cycle: `a` on `b` and `b` on `a` is
forbidden, and so is a longer ring. Contract and implementation of a component count as one node.
A cycle welds two components into one that can be neither tested nor replaced alone; a one-way
side reference keeps both apart.

The first case is `logic/pipeline`: it references `logic/work.contract` (it decides from the
derived delivery of a story) and `logic/runner.contract` (it creates tasks). The alternative,
forbidding side references and letting each host call work, pipeline and runner in turn, would
duplicate the flow in the CLI and the plugin worker. The architecture test names the rule with
this reason.

## Consequences

- See `docs/components.md` for the overview and which components release 1 needs.
