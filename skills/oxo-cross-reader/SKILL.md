---
name: oxo-cross-reader
description: Have a second agent on another model check a proposal for a decision that is expensive to reverse (stack, hosting, integrations, data model, an architecture cut), or a fix to one, before you show it to the human. Use before presenting such a proposal, or when asked to cross-read or second-check one.
---

# Cross-reader

You plan or decide something with a human, and a proposal of yours is ready. Before the human sees
it, a **reader** on another model checks it against the project's **records** and returns its
**objections**. Then you show the human the proposal and the objections together. The reader sees
the proposal and the records, never your conversation: it reads with fresh eyes.

The skill folder is the folder of this file; `reader.md` and `adapters/` below lie in it.

## When to call it

Call it for every proposal on a decision that is **expensive to reverse**: stack, hosting,
integrations, data model, architecture cuts. Call it again for every fix to such a proposal: a
correction is where new concepts pile up. A detail one story can change later goes to the human
directly.

## Arguments

| Argument | Meaning |
| --- | --- |
| `--proposal <file>` | the proposal, as the human would read it |
| `--records <paths>` | the records to check it against, comma-separated files or folders; default: the reader finds them in the project |
| `--model <name>` | the model the reader runs on; default: a strong model other than yours |

Free text after the skill name is the proposal.

## Steps

1. **Write the proposal down** in a file outside the project's records, word for word as you will
   show it. Add every earlier answer of the human it rests on, quoted, with when they gave it:
   the reader knows only what the file and the records hold. Done when a stranger could check
   the proposal from the file and the records alone.
2. **Start the reader** on another model, read-only, with the project folder as its working folder
   and this prompt:

   > Read `<skill folder>/reader.md` and act as it says. Proposal: `<proposal file>`.
   > Records: `<paths, or "find them in the project">`.

   `adapters/` holds one file per agent: how that agent starts a second agent on a chosen model,
   and how it learns its own model. Read the file of the agent you run in. Take the model the
   caller named; else the strongest model you can start that differs from yours; else your own,
   in a fresh subagent where your agent has one, or else read it yourself as `reader.md` says.
   Done when the reader has returned its answer.
3. **Build the result**: a first line naming the model the reader ran on, then the reader's answer
   unchanged.

   ```
   Model: <model id> (another model than the caller's)
   Model: <model id> (the caller's model: <why no other model could run>)
   ```

4. **Show the human** the proposal and the objections together, in one message and in the human's
   language: each objection with its source and consequence, and the model line. Or revise the
   proposal by the objections first and show the revised proposal with what changed and which
   objection caused it. An objection you hold wrong stays in the message, with your reason. With
   `No objection.`, show the proposal with one line naming the model that found nothing.

A caller that passed `--proposal` gets the result of step 3 and shows it itself.
