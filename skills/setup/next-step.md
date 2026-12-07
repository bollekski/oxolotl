# Next step

Close setup or a stage with these two steps.

1. Say once how to change what was just recorded: invoke the same skill again, with the same
   stage number for `stage`, which reads the record and revises it with the user. A decision
   changes through a new decision that supersedes it. A stage outside the selection joins
   through `oxo init --stages <list>`.
2. Run `oxo next --json` from the Git root.
   - With `stage`, name its number and effective skill. The bundled `stage` takes the stage
     number as its argument, such as `stage 3`. Offer both ways on: a fresh session that
     invokes that skill, or invoking it here. Recommend the fresh session when this
     conversation has grown long; the next stage reads everything it needs from the records.
   - Without `stage`, every selected stage is reached and the work tree is next. Offer to cut
     the first epic with its features from the original request in `north-star.md`, or from a
     request the user states when the project has none, with the skill `skills` maps to
     `raw-epic`, or the bundled `shape` without one. Offer a fresh session or this one, as above.
