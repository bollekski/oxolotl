# Next step

Close setup or a stage with these steps.

1. Say once how to change what was just recorded: invoke the same skill again, with the same
   stage number for `stage`, which reads the record and revises it with the user. A decision
   changes through a new decision that supersedes it. A stage outside the selection joins
   through `oxo init --stages <list>`.
2. When the [open points](../operator/open-points.md) hold questions to an outside person, offer
   to compose them for that person.
3. Run `oxo next --json` from the Git root.
   - With `stage`, name its number and effective skill. Write its working note
     `.oxolotl/notes/stage-<n>.md` as [the stage](../stage/SKILL.md) shows it, with the user's
     choice of deciding much or little: setup's answer, or the one the closing stage carried.
     Propose a pause and name the command that continues, such as `/stage 4`, and the note's
     path. When the next stage is 4, say before it that this stage is heavy and recommend taking
     it on a calm day, as a point of its own; name no times.
   - When the next stage runs with another model than this session ([the stage](../stage/SKILL.md),
     "Model"), propose a restart: clear the session, set the model you name, and send the note's
     path as the follow-up prompt. The reason: switching the model in a running session rereads
     the whole conversation uncached; a restart reads only the records. Otherwise offer to go on
     here. Give another reason for a fresh session only when it holds, such as a context that is
     nearly full by its measured use.
   - Without `stage`, every selected stage is reached and the work tree is next. Offer to cut
     the first epic with its features from the original request in `north-star.md`, or from a
     request the user states when the project has none, with the skill `skills` maps to
     `raw-epic`, or the bundled `shape` without one. The cut reads the open points first and
     closes the rows it settles. Offer a fresh session or this one, as above.
