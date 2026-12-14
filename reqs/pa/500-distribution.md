---
type: feature
---
# 5. List oxolotl in the plugin directory of the first PA provider

## Goal
A user of the first PA provider finds oxolotl in that provider's plugin directory and connects
it to oxolotl on their own machine, without a private developer connection.

## Decisions (user, 2026-12-14, epic `pa`)

- Each PA provider lists plugins or connectors in its own directory with its own review.
  Listing oxolotl there is the reach the epic `pa` is for. First provider: OpenAI Dots, the
  first adapter of `pa/100-communication`.
- First find out whether the directory accepts an entry without a hosted service. A directory
  entry usually carries one fixed address; every user's oxolotl runs on their own machine with
  an endpoint of its own. No running costs (decision in `pa`) holds: no hosted service, relay
  or hosting paid by the user or the project.
- Until the listing, stages 1–4 and their demonstrations use a private connection of the
  user's PA.
- The listing describes what oxolotl does on that provider (rule "Host listings" in
  `AGENTS.md`).

## Open
- What the directory's review asks for, and whether it accepts an endpoint per user.
- Whether the listing waits for stage 4 or can start after stage 1.
