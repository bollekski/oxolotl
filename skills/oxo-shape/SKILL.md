---
name: oxo-shape
description: Turn a request, file or issue into a requirement, or split a feature into stories.
---

# Shape

Use the user's language in conversation and the project's language for requirements. Carry the request through handoff yourself. If the user chooses an interview, prototype or slicing skill, use it for that step and carry its findings forward.

## 1. Interview the user

In an oxolotl project, read the [open points](../oxo-operator/open-points.md) before cutting a work
tree. Use the protocol when writing the requirements and close the rows the cut settles.

Read the supplied source, including the text and reference of any supplied issue. Find related work, its parent, children and prerequisites. On a repeat visit, start from the existing item and its decisions. Inspect just enough code to establish what already works.

For a change to an existing service, start from the project's architecture records. Trace the affected contracts, consumers and data through code and tests.
Identify which versions must coexist, any migration and rollout order, and the contract
or integration tests that demonstrate compatibility. Take unresolved impacts into the interview.

Then interview the user before choosing a level. Ask one question at a time and give your recommended answer with it. Cover who needs what outcome and why, the scope and its exclusions, how acceptance is observed, and every choice the source leaves open whose alternatives change what the builder must deliver. Where sources disagree, look for a recorded decision that explains the change and put any remaining difference to the user. When the source already settles all of this, carry your understanding into step 2 and let the user confirm it together with the level.

The interview is done when the source or the user has settled the goal, scope, acceptance and every open choice, or the user has handed a choice to the builder.

## 2. Choose the smallest suitable level

Apply [the level definitions and session budget](levels.md) to the change from today's behaviour. Reuse a fitting parent. A story or feature can stand alone. Tell the user the level, its parent and why it fits this level and neither the next smaller nor the next larger one, in two or three sentences. Write once they agree. If two levels still fit, describe the concrete difference in what the user would get and let their answer decide.

When the user asks to discuss the cut, save the requirements already settled by the source. Show which outcome the first story would deliver on its own and what a later story would add. Let the user settle the cut before marking stories ready to build.

## 3. Write the requirement

- **Story.** Give the builder the outcome, the existing behaviour and decisions it relies on, and observable acceptance criteria. For each criterion, describe the situation, action and result someone can check. Explain briefly why this build fits a session.
- **Feature.** Write the spec from the source and answers. Preserve constraints, exclusions and their reasons. When prerequisites are ready, propose stories that each demonstrate a change end to end. Give each the story handoff above. Check the cut against the whole spec, including cases that cross story boundaries. If a dependency or open design question prevents a sound cut, hand over the spec with the exact prerequisite, decision or prototype observation that would let slicing resume.
- **Epic.** Record the common goal, source and shared decisions. Cut to independently valuable features. Each can start with a goal and source reference. Carry examples, reasons, conditions and open decisions to the feature that owns them so a later session can resume there.

## 4. Hand it over

For each affected service, put its agreed behaviour and checks in the story that delivers
them. An API request and its observable response or side effect can demonstrate a whole story.
Keep deployment order in the spec. In an oxolotl project, record build prerequisites with
`blocked_by`. After saving the cut, use `oxo next --json` to identify its stories available
for a run. Leave the start to the user's request.

Keep the original source reference with the result. Distinguish requirements from options, assumptions and open decisions throughout the handoff. When you infer a capability or suggest a design detail, label it as a proposal. Include it in acceptance criteria once the source or the user confirms it.

In an oxolotl project, change work through `oxo`, as the oxolotl skill describes. Read existing
items with `oxo show <id> --json`. Use `oxo edit` for text, `oxo set` and `oxo unset` for facts,
`oxo move <id> --parent <id>` to change the parent, and `oxo remove` for obsolete work. For a
missing item use `oxo add <type> [<name>] --json`. Supply `<name>` locally and omit it in a GitHub
project. Use the returned id for later commands, including adding children with `--parent`.
Run `oxo check --json` and resolve every finding of your changes.

Return the item references and any decision needed to continue. With no configured write destination, return the shaped requirements themselves. The requirement handoff completes the request.
