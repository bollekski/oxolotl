# Stage 6: Principles and verification gates

- **Read:** the project settings, the rule packages listed in `rules`, other existing rules and
  the available build, lint and test commands.
- **Ask:** what every change must satisfy in this project. Turn each automatable check into a
  named command that runs from the root, and each judgement that needs review into a principle.
  Leave out what an adopted rule package already says. Agree on at least one of each.
- **Write:** the `principles` list and the `verify` mapping from names to commands in
  `.oxolotl/oxolotl.json`.
