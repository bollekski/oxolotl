---
kind: rule
---
# Architecture

- Each module hides one decision that can change. Cut by reason for change, not by process step:
  what changes together lives together.
- Expose only what a caller needs today. Everything observable becomes contract, order, timing
  and error texts included.
- Domain logic depends on interfaces. Database, framework, network, file system, clock and third
  party services sit behind an interface at the edge, and the domain logic runs in tests without
  them.
- Dependencies point in one direction, without cycles.
- An object talks to its direct neighbours and tells them what to do instead of querying their
  state and deciding for them.
- Compose behaviour from parts. Inherit only for true subtypes that fulfil the whole contract of
  the supertype.
- An interface with a single implementation exists only at the edge to technology or for tests.
- An incompatible interface change goes in three steps: extend, migrate the callers, remove the
  old form.
