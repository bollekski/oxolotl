---
name: oxo-shape
description: Turn a request, file or issue into a requirement, or split a feature into stories.
---

# Shape

Use the user's language in conversation and the project's language for requirements. Carry the request through handoff yourself. If the user chooses an interview, prototype or slicing skill, use it for that step and carry its findings forward. Every recommendation you give names the strongest argument against it.

## 1. Interview the user

In an oxolotl project, read the [open points](../oxo-operator/open-points.md) before cutting a work
tree. Use the protocol when writing the requirements and close the rows the cut settles.

Read the supplied source, including the text and reference of any supplied issue. Find related work, its parent, children and prerequisites. On a repeat visit, start from the existing item and its decisions. Inspect just enough code to establish what already works.

For a change to an existing service, start from the project's architecture records. Trace the affected contracts, consumers and data through code and tests.
Identify which versions must coexist, any migration and rollout order, and the contract
or integration tests that demonstrate compatibility. Take unresolved impacts into the interview.

The interview ends when both sides can say what the request is, what it rests on, what it changes and what is still open. Keep a list of the open questions as a tree: each decision leads to the decisions that depend on it. Ask the question whose answer unblocks the most others, one at a time, with your recommended answer and its strongest argument against it. Facts are yours to look up (code, records, the user's tools, documentation); decisions are the user's. A question that talking cannot settle, such as whether a provider exists or how something feels, becomes a check: research, a trial with a tool that exists, or a prototype.

Press on a vague answer until it names something observable, and name a gap or a contradiction where you see it, between answers, sources and records. Take "I don't know" as an answer: record it as open and go on. Never ask what the source or the code already answers.

### Topics

Work through these in order; each answer changes the questions after it.

1. **Today.** What does the user do today for this request, and what do the tools they already have (the host this session runs in, apps, services) deliver for it? Look up what each delivers, features the user has not mentioned included, and show what you find.
2. **Assumption.** Name the assumption the request rests on: the one that makes the work worthless if it is wrong. It counts as checked when you can cite the source, record or result that confirms it. The user's word confirms only their own needs and habits. Name the cheapest check for an unchecked one.
3. **Outcome.** Who needs what outcome and why, the scope and its exclusions, and every choice whose alternatives change what the builder must deliver.
4. **Consequences.** Say them yourself, without waiting to be asked: what changes for the people who use it and for behaviour that exists; what breaks or gets harder later; the edge case that breaks the idea; what it costs to keep (maintenance, new concepts, steps the user must take).
5. **Acceptance.** How someone observes that it works.

A clear and checked request takes a short pass. Use the playback below to state your understanding per topic and let the user correct it. For a request that is expensive to reverse or reaches several components, services or people, pursue each unresolved topic until it has an answer or an explicit open point.

### Play it back

Before recommending a result, say the request back in a few sentences of your own. Cover what and why, what the user does today and what their tools deliver, the assumption and its supporting evidence or pending check, the consequences and what stays open. Ask whether both sides mean the same. Correct it until the user says yes.

Record the confirmed playback in any requirement you create or update, whatever the result. If the request stays in an open point, keep the playback there. If neither exists, return it with the result.

### Result

Recommend one result with its strongest argument against it, and let the user choose:

- **Build**: their tools leave a gap worth the work, and the assumption is checked. Go on with step 2.
- **Check first**: the assumption is unchecked. Cut no stories until it is confirmed. Hand over the check as the next step, as step 4 describes.
- **Don't build**: a tool they have covers the request, the gap is not worth the work, or a check refuted the assumption. Return the reason. If the request is already an item, add the reason to it and set `disposition: wontfix` once the user agrees.

The interview is done when the user has confirmed the playback and chosen the result.

## 2. Choose the smallest suitable level

Apply [the level definitions and session budget](levels.md) to the change from today's behaviour. Reuse a fitting parent. A story or feature can stand alone. Tell the user the level, its parent and why it fits this level and neither the next smaller nor the next larger one, in two or three sentences. Write once they agree. If two levels still fit, describe the concrete difference in what the user would get and let their answer decide.

When the user asks to discuss the cut, save the requirements already settled by the source. Show which outcome the first story would deliver on its own and what a later story would add. Let the user settle the cut before marking stories ready to build.

## 3. Write the requirement

- **Story.** Give the builder the outcome, the existing behaviour and decisions it relies on, and observable acceptance criteria. For each criterion, describe the situation, action and result someone can check. Explain briefly why this build fits a session.
- **Feature.** Write the spec from the source and answers. Preserve constraints, exclusions and their reasons. When the assumption is checked and prerequisites are ready, propose stories that each demonstrate a change end to end. Give each the story handoff above. Check the cut against the whole spec, including cases that cross story boundaries. If a dependency or open design question prevents a sound cut, hand over the spec with the exact prerequisite, decision or prototype observation that would let slicing resume.
- **Epic.** Record the common goal, source and shared decisions. Cut to independently valuable features. Cut only the first feature into stories. Every other feature keeps its goal and source reference; cut it on a later visit, once the first feature is built or a check has confirmed the assumption that other feature rests on. Carry examples, reasons, conditions and open decisions to the feature that owns them so a later session can resume there.

## 4. Hand it over

When the result is **Check first**, the check is the handoff. State what to do, which result
confirms the assumption and which one ends the request. In an oxolotl project, add it as a row to
the [open points](../oxo-operator/open-points.md), closed by the result of the check. Write a
feature or epic with its goal and source, without stories, and give it `needs-info` with the row,
as the open points describe for a story. A request the size of a story stays in the row until
then, unless it is already an item. A confirmed assumption resumes shaping at what to build; a
refuted one leads to Don't build.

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
