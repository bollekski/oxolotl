# Size scale and risk

A project of oxolotl carries two separate axes in `.oxolotl/oxolotl.json`: its **size** (`xs` to `xxl`)
and its **risk** (`low | medium | high`). Size proposes stages and the factory decision. Risk
guides the scope of stage 6 and the setup of the pipelines. oxolotl's domain
model describes both under "Size and risk". Both are unset until
set by hand or through the sizing in stage 2, and both apply to the whole project.

```json
{
  "size": "m",
  "risk": "high",
  "sizing": "docs/sizing.md"
}
```

## Size

The size is a judgement against the anchors below, not a computation. The guide values, the
number of deployables and the integrations support it in the sizing record. When the input is
vague, the record states one value and the assumptions it rests on. When a project grows, a new
sizing decision supersedes the old one; oxolotl never changes the size by itself.

The anchors measure scope: features, roles and integrations.

| `size` | Scope | Example | Guide value, at most | Factory |
| --- | --- | --- | --- | --- |
| `xs` | up to 3 features, one role, no integration | a drinks list for the bar counter | 0 epics, 3 features | no |
| `s` | one epic, about 8 features, 2–3 roles, one integration | a bakery's order app for its customers and bakers | 1 epic, 8 features | the user's judgement |
| `m` | a few epics, several roles, 2–3 integrations | a craft business's orders, scheduling and invoicing | 5 epics | yes |
| `l` | many epics, many roles, several integrations | a web portal of an insurer for customers, brokers and clerks | 15 epics | yes |
| `xl` | a product line with many features, roles and integrations across satellite apps | a SaaS with tenants, mobile apps and a public API | 40 epics | yes |
| `xxl` | many products, each with its own features, roles and integrations | a global streaming platform | no bound | yes |

`oxo status --json` reports the stages that size proposes as `proposedStages`.

`oxo check` warns (`outgrown-size`) when the work tree holds more epics or features than the
guide values of the size; `oxo status --json` carries the same growth in `growth`. The size stays
as it is until the user records a new one.

### Questions that tip a size

Between two neighbouring sizes, these questions decide. Each answer that points to the larger
side tips the size one step up:

- **Users**: does anyone besides the author use it, and do users act in different roles?
- **Number of users**: one person, a team, one customer's staff, or many customers at once?
- **Platforms**: one platform, or web, mobile and desktop side by side?
- **Integrations**: does it talk to other systems, and how many of them must keep working?

Money and sensitive data count toward the risk only, never toward the size.

## Risk

The risk states what a defect costs. It has three levels and is justified by factors in the
sizing record. Without `risk`, the project has not assessed it yet.

Risk factors:

- **Money**: a defect loses or misdirects money, the user's or the customers'.
- **Sensitive data**: a defect exposes or corrupts personal, health, financial or confidential data.
- **Reach**: many users, or users who depend on the product for their work.
- **Reversibility**: a defect cannot be undone, such as a sent message, a deleted record or a
  published release.
- **Regulation**: law, contracts or audits demand evidence of review.
- **Integrations**: a defect spreads into systems the project does not control.

`low` fits a project where none of these factors applies, `high` one where a defect would
touch money, sensitive data or many people; everything between is `medium`.

## Risk and the pipelines

The risk acts on no run. What a run does stands in its pipeline file and step files, which
`oxo init` writes and the user owns. The guided setup reads the risk to propose them:

- `low`: a verify step that checks the acceptance criteria, `"merge": "auto"`.
- `medium` and `high`: a verify step whose brief also reviews the code against the project's
  rules and the spec, `"merge": "human"`.

In an [adopted project](project-records.md#adopted-project) whose contribution rules require a
human approval or a check that only CI runs, propose `"merge": "human"` at every risk.

`merge` in a pipeline file says who brings the run's branch into the branch it started from:
`auto` the run itself once every item is verified, `human` the user. `oxo check` reports an
invalid `size` or `risk` as an error (`invalid-setting`).
