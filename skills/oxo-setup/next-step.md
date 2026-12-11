# Next step

Close setup or a stage with these steps.

1. Say once how to change what was just recorded: invoke the same skill again, with the same
   stage number for `oxo-stage`, which reads the record and revises it with the user. A decision
   changes through a new decision that supersedes it. A stage outside the selection joins
   through `oxo init --stages <list>`.
2. When the [open points](../oxo-operator/open-points.md) hold questions to an outside person, offer
   to compose them for that person.
3. Run `oxo next --json` from the Git root.
   - With `stage`, name its command and open its working note
     `.oxolotl/notes/stage-<n>.md`, creating it as [the stage](../oxo-stage/SKILL.md) shows if absent.
     Preserve its existing answers, including any user change for that stage. Follow
     `stage.effectiveSkill` from the command output. For stage 4, give the advice under **Before**
     in [Architecture](../oxo-stage/4-architecture.md) at the handover and record it in the note.
   - Apply **Model** from [the stage](../oxo-stage/SKILL.md) for a handover or direct start.
     When the stage needs another model, propose a restart: clear the session, set the model
     and effort you name, and send the working note as the prompt. Switching the model in a
     running session rereads the whole conversation uncached. A restart reads only the records.
     Name the model and effort with the stage's own reason: stages 1 and 4 shape every later
     decision. Leave the unset risk out of the reason, since stage 1 always comes before sizing.
     When the model and effort fit at the handover from setup to stage 1, continue here from
     the opening answer and carry forward both review choices. At other handovers, offer to
     start or pause with the command and note path. Ask for the required effort if it needs
     adjusting. Give another reason for a fresh session only when it holds, such as a context
     that is nearly full by its measured use.
   - Without `stage`, every selected stage is reached and the work tree is next. Offer to cut
     the first epic with its features from the original request in the North Star identified
     by [project records](../oxo-stage/project-records.md), or from a
     request the user states when the project has none, with the skill `skills` maps to
     `raw-epic`, or the bundled `oxo-shape` without one. The cut reads the project's
     [protocol of open points](../oxo-operator/open-points.md) first and closes the rows it settles.
     Propose a pause before the cut and give the command to start it. The completed stage's
     records carry the outcome.
   - When the user is preparing to run automated work and wants to set up its agents, skills,
     test files or coaching, use [configure automated runs](factory.md) or give
     `/oxo-setup factory` for a separate session.
