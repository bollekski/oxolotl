---
name: stage
description: Run a project stage with the user and record its outcome. Takes the stage number, 1 to 7.
disable-model-invocation: true
---

# Stage

Work from the Git root. The argument is the stage number. Without one, run `oxo next --json` and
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

Continue this stage with the skill `stage` and the argument 4; read this note first.

Decide: little (setup); little for the rest of this stage since 2026-12-10 (two bare approvals)

## Decided
- One deployable, a web app — you, 2026-12-10

## Open
- Hosting in the EU only? — closed by: answer from the client
```

Record each answer in the note as soon as the user gives it.

## Model

At risk `medium` or higher, and while the sizing has set no risk, stages 1 and 4 run with the
agent's strongest model and high effort, and you recommend the companion. At risk `low` every
stage runs at the agent's default model and you only offer the companion.

## Procedure

1. Read the working note when one exists and continue from it. Read the
   [open points](../operator/open-points.md) and what the stage file names. Done when you know
   what is decided, what is open and which open points this stage closes.
2. Name the current choice of deciding much or little in half a sentence; it stands in the note,
   and without one ask the user once.
3. Do what the stage file names under **Before**. When it has an **Open** line, ask that open
   question next and record the answer; "you do it" is a valid answer and brings the bundle.
4. Show one bundle with two lists, decided and open; every item names its source. Decided holds
   what records, material and earlier answers settle. Open holds every fact still without a
   source and every choice the stage file names, each choice with two or three viable options,
   their trade-offs and your recommendation. When the user decides much, ask each choice as a
   question of its own; when little, the recommendations stand in the bundle for one answer.
5. Show the proposal: its content, the files to write and the exact settings. Revise with the
   user until they approve it explicitly.
6. Write what the stage file names. A decision is a new `docs/adr/NNNN-slug.md` with the next
   free number and the stage's `category` in its frontmatter; it references a decision it
   replaces with `supersedes`. Every decision ends with the section `## Reopens when`, which
   names the open answers that would reopen it, or "nothing open". A change to
   `.oxolotl/oxolotl.json` keeps every other setting. Then do what the stage file names under
   **Then**, if anything.
7. Move the note's open list into the open points, each row with what closes it, and close the
   rows this stage settled with their record. Then delete the note.
8. Report the saved paths and settings in the user's words and close the stage with
   [the next step](../setup/next-step.md).
