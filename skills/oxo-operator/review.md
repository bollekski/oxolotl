# Second opinions

## At entry

At the start of setup and each stage, offer both ways to get a second opinion in one question.

- **Companion** watches this session's turns and reports gaps with suggested answers. It costs
  about as much as the operator. Recommend it when the project's risk is medium, high or not yet
  assessed. Offer it at low risk. If it already watches this session, say so and keep using it.
- **Cross-reader** checks one proposal for a decision that is expensive to reverse, ideally on
  another model. The user sees the proposal and objections together.

Explain that accepting the companion lets a separate agent from the same provider read this
session and its project records. On yes, run `oxo companion --agent <agent> --json` from the Git
root, with your own agent's name. Name the returned terminal, or report the command's error
and continue the interview. Keep the cross-reader choice for this setup or stage.

## Open findings

At a stage start or resumption, before your first question, read `.companion/findings.md` in the
Git root if it exists. Tell the user which findings remain open, with their numbers and what they
affect. A missing file means there are no recorded findings.

## Before an expensive decision

If the user chose the cross-reader, apply the [cross-reader skill](../oxo-cross-reader/SKILL.md) before
showing a proposed stack, hosting, integration, data model or architecture cut, and again for a
revision to one. Ask for approval before each transfer of project material to another session or
provider. Name the material and the reader. Give the reader the proposal and relevant project
records. Show its objections alongside the proposal, in the same message that asks for a decision.
