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

## Procedure

1. Read what the stage file names. When the records already settle its questions, propose to
   adopt them and ask only about gaps and conflicts.
2. Ask the user what the stage file names, one question at a time.
3. For each choice the stage file names, lay out two or three viable options with their
   trade-offs and recommend one. Wait for the user's choice before drafting.
4. Show the proposal: its content, the files to write and the exact settings. Ask for explicit
   approval and wait. Revise with the user until they approve.
5. Write what the stage file names. A decision is a new `docs/adr/NNNN-slug.md` with the next
   free number and the stage's `category` in its frontmatter; it references a decision it
   replaces with `supersedes`. A change to `.oxolotl/oxolotl.json` keeps every other setting.
   Then do what the stage file names under **Then**, if anything.
6. Report the saved paths and settings and close the stage with
   [the next step](../setup/next-step.md).
