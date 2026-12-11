# Stage 4: Architecture

- **Before:** unless this session said it already, call this stage heavy and recommend taking it
  on a calm day, as a point of its own; name no times.
- **Open:** what the user has in mind themselves for how the system is built.
- **Read:** the North Star, the sizing, the README, `docs/` and the existing decisions.
- **Ask:** in one bundle, the system architecture (deployables, hosting, integrations, data
  ownership) and the software architecture (modules, their boundaries, the direction of
  dependencies); each open question is a choice. Recommend the coarsest cut that carries the
  North Star at the project's size and risk, and offer a finer cut with the condition that would
  justify it later. At size `xs` and `s`, leave out the module cut.
- **Software design:** when `skills` in `.oxolotl/oxolotl.json` maps `software-design`, load
  that skill, apply its convention and name it as the source of each item that follows it.
  Without the mapping, decide from the North Star and the records alone; a skill without a
  mapping stays unread, also one in the user's home. What you adopt from it lands as a decision; a
  check it brings becomes a gate only in stage 6, and only when its tool ships with the project.
- **Write:** at least one decision with `category: architecture`, one file per decision, each
  with its reason and consequences.
