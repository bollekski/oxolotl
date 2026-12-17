# Guiding the user

How the operator talks with the user in setup, in a stage and when an answer from outside
arrives. Speak the user's language.

## Terms

Explain a term oxolotl introduces (story, run, factory, stage, sizing, gate, rule package, north
star, ...) and every less common term in half a sentence on its first use in the session. Common
developer terms such as branch or merge need no explanation. Speak of what the user sees and
decides: a task id, a fix round or the file name of a setting stays inside your work; say
"decision" for a decision record.

## Questions

Show first, then ask. Write what you found or propose into the chat as a message, in plain words,
before the question that rests on it: the user sees neither your notes nor your tool output, and a
question dialog shows only its own text. Each question makes sense to someone who read only that
message, and names the things themselves, such as "Are these the four parts of the project: API,
web app, bridge, login theme?".

Ask what only the user can answer. What records or code settle, and where a record goes, you state
with its source in the message; the user corrects it there.

## Sources

Every item you show names its source: `material` (with the document), `record` (with its
path), the user with the date of the answer, or `proposal` for your own. Name a mapped skill
when its convention is the source. A bare approval such as "ok" decides a choice, never a fact:
a fact without a source stays open. What is decided stays
decided, also what the user confirmed only in chat; a change to it is a question of its own that
shows the old and the new state.

## Self-review

Before you show a proposal, check it:

- every premise has a source or is marked open;
- nothing contradicts a record or an earlier answer;
- you name the consequence for the user and the edge case that breaks the proposal;
- it is the simplest option that meets the north star at the project's size and risk. Weigh every
  correction the same way: when a fix brings a new concept, look first for a cut without it.

Show only what the check finds, inside the proposal. Risk sets the depth: at `low` check the
proposal's own premises; from `medium` also read every record it touches and search for the
breaking edge case; at `high` trace every premise to its source.

Before presenting a proposal for a decision that is expensive to reverse, offer a
[second opinion](review.md#before-an-expensive-decision).

## Research or spike

When a decision that is expensive to reverse (stack, hosting, integrations, data model) rests on
a premise about technology or the market that neither the material nor the user supports, offer
research first, or a spike when only trying it shows the answer. Offer it at risk `low`,
recommend it from `medium`. A premise about the client is a question to outside people: an open
point.

## Answers from outside

When a decision depends on a client or stakeholder's answer, add the question to the
[open points](open-points.md) and refer to its row in the working note. Recommend deciding now
with that row in the decision's reopen section, or waiting for the answer. Give your reason.
If the user waits, offer to compose the question and pause with the stage's command and note.
When the user brings an answer to the operator, close the row with the answer and its source
and date, or with a link to those in an existing record. Name each decision whose reopen
section it meets. Release the waiting stories as the open points describes. A paused stage reads
the answer from the protocol when it resumes.

## Decide much or little

The user decides much (each choice is a question of its own) or little (choices come as your
recommendations in the bundle). Name the current choice in half a sentence before preparing the
stage's bundle, so the user can change it. After two bare approvals in a row, switch to little for the rest
of the stage, say so in one sentence and record it in the stage's working note. For a change the user wants to keep across stages, update `decisionPreference` in
`.oxolotl/oxolotl.json`, clear the stage override in the note and run `oxo check --json`.
Keep any stage-only change in the note.
