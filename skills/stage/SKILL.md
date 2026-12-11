---
name: stage
description: Run a project stage with the user and record its outcome. Takes the stage number, 1 to 7.
disable-model-invocation: true
---

# Stage

Work from the Git root. Read and report [open findings](../operator/review.md#open-findings).
The argument is the stage number. Without one, run `oxo next --json` and
take the number of its `stage`; when it has none, ask the user which stage to revise. The file of
the stage says what to read, what to ask and what to write:

1. [North Star](1-north-star.md)
2. [Sizing](2-sizing.md)
3. [Factory](3-factory.md)
4. [Architecture](4-architecture.md)
5. [Stack](5-stack.md)
6. [Principles and verification gates](6-principles.md)
7. [Rule packages](7-rules.md)

Talk with the user as [the guide](../operator/guide.md) says: terms, sources, self-review,
research, answers from outside, deciding much or little. Aim for one to three answers per stage.

## Working note

The stage keeps its working note at `.oxolotl/notes/stage-<n>.md`. It holds everything the
next session needs, so the note alone serves as its prompt:

```markdown
# Stage 4: working note

Continue with `/stage 4` from the Git root. Read `.oxolotl/notes/stage-4.md` first.

Decide: much (setup); little for the rest of this stage since 2026-12-10 (two bare approvals)

## Decided
- One deployable, a web app — you, 2026-12-10

## Open
- Hosting in the EU only? — closed by: answer from the client
```

Record each answer at once with its date, and record where to continue. Keep the standing
choice from setup separate from any choice for this stage. When you pause an unfinished stage,
give its command and note path so the user can resume from the note alone.

## Model

At risk `medium` or higher, and while the sizing has set no risk, stages 1 and 4 run with the
agent's strongest model and high effort. At risk `low` every stage runs at the agent's defaults.

## Procedure

1. Read the working note when one exists and resume at the step it records. Read the project's
   protocol as [open points](../operator/open-points.md) describes and what the stage file names.
   Done when you know what is decided, what is open and which open points this stage closes.
   On direct invocation, apply **Model** and the restart instructions in
   [the next step](../setup/next-step.md) before the interview. Prepare the note before a pause
   or restart, and carry the selected model and effort into its prompt.
2. Offer a second opinion as [at entry](../operator/review.md#at-entry) describes. Name the
   current choice of deciding much or little in half a sentence; it stands in the note,
   and without one ask the user once.
3. Do what the stage file names under **Before**. Ask its **Open** question, or open by asking
   what the user wants to settle in this stage. Record the answer before the bundle.
   "You do it" hands you the proposal. On resumption use the opening answer already in the note.
4. Show one bundle with two lists, decided and open; every item names its source. Decided holds
   what records, material and earlier answers settle. Open holds every fact still without a
   source and each unsettled choice from the stage file, with viable options, their trade-offs
   and your recommendation. Review the bundle as the guide directs. Include the proposed records
   with their paths and the effective settings in the user's words so approval can cover them.
   When the user decides much, ask each choice as a question of its own. When little, ask for
   one answer to the recommendations in the bundle.
5. Revise in response to the user until they approve the proposal. Ask separately before
   changing a previous decision, naming its old and proposed state. Record the answer when the
   user delegates a choice or approves a proposal. Keep unsupported facts open.
6. Write what the stage file names. A decision is a new `docs/adr/NNNN-slug.md` with the next
   free number and the stage's `category` in its frontmatter; it references a decision it
   replaces with `supersedes`. Every decision ends with the section `## Reopens when`, which
   names the open answers that would reopen it, or "nothing open". A change to
   `.oxolotl/oxolotl.json` keeps every other setting. Then do what the stage file names under
   **Then**, if anything.
7. Move the note's open list into the open points, each row with what closes it, and close the
   rows this stage settled with their record. Carry the standing choice forward to the handover,
   then delete the note.
8. Report the decision and document paths and the effective settings in the user's words.
   Close with [the next step](../setup/next-step.md).
