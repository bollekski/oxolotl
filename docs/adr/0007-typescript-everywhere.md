---
category: stack
---

# TypeScript for core, CLI and plugin

The core, the CLI and the Orca plugin are written in TypeScript on Node. The CLI ships as an npm
package with a `bin`; the plugin worker (Node 24 inside Orca) imports the core as a library.

## Options considered

- **TypeScript everywhere** (chosen). One language and one set of types for the contract; the
  plugin worker needs no binary on its minimal `PATH` (`docs/orca-facts.md`); the component
  gate for TypeScript exists.
- **Go CLI and TypeScript plugin.** A static binary is handy for agents, but the plugin would
  have to bundle and locate it and talk to it only through JSON.

## Consequences

- Agents need `node` on their `PATH`; Orca's terminals have it.
- Tests from the earlier Go core can only be ported as test cases, not reused.
