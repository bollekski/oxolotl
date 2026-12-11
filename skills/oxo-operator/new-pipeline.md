# New pipeline

Follow this only when the user asks for a new pipeline. Write each file only after the user
approved it.

1. Work from the Git root. Read the project's existing pipeline and step files under
   `.oxolotl/` and the risk in `.oxolotl/oxolotl.json` when set. Use the existing files as
   examples and offer to reuse a step if its brief and execution settings fit.
2. Interview the user about the pipeline name and purpose, its steps and their order,
   which steps must wait for which, and which fix step and round limit to use after an
   unmet verdict. Confirm the brief, agent, model and effort for every step, including
   the fix step. Offer runner defaults where the user delegates a choice. Confirm how to
   merge the result and any coordinator settings the user wants to override. For low risk,
   suggest checking acceptance criteria and merging automatically. For medium or high risk,
   suggest also reviewing against the spec and project rules and leaving the merge to the user.
3. Show the complete configuration and paths, with the files to be written and the steps
   to be reused. Ask for explicit approval and wait. Revise with the user until they approve.
   Give new steps and the pipeline unused names so existing pipelines keep their behavior.
   After approval, write the step files first, then the pipeline file.
4. Run `oxo check --json` from the root. For any findings, explain what needs to change,
   get approval for the correction and run the check again. A failed command or a finding
   keeps the task open. Report the paths and successful check only when the command exits
   zero and reports an empty `findings` list.

## File formats

- `.oxolotl/steps/<id>.md`: Markdown with frontmatter `kind: build`, `kind: verify` or
  `kind: fix`; add `purpose` (`cut`, `story`, `bug`, `verify`, `review` or `fix`) when the step starts
  another skill than its kind, and `agent`, `model` and `effort` for the confirmed overrides. The body is
  the brief. It can use `{id}`, `{story}`, `{refs}`, `{principles}` and `{verify}`.
- `.oxolotl/pipelines/<name>.json`: `steps` is an ordered list of build or verify step
  entries, each with a `step` ID and optional `deps` array of step IDs in that list.
  Encode required execution order as dependencies. Use unique IDs, avoid cycles and
  reserve `fix` and IDs ending in a hyphen and digits for fix-round task names.
  `fix` holds a fix step ID in `step` and a nonnegative integer in `rounds`. Omit it
  when the user chooses no fix step. Set `merge` to `auto` or `human`. An optional
  `coordinator` object accepts `agent`, `model` and `effort`.
