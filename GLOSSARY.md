# oxolotl

oxolotl is a software factory designed to improve itself using evidence from past runs.
It takes software projects from the initial goal through implementation and review.

## Language

### Project setup

**Factory**:
The system of **Pipelines**, agents and checks that turns planned work into reviewed software.

**Operator**:
An agent session that guides the user through project setup or configuration and records the
choices they confirm.

**North Star**:
The project's statement of the outcome it seeks and the principles that guide it.

**Sizing**:
The assessment of a project's expected scope and of the consequences of defects. Its results
are the project's **Size** and **Risk**.

**Size**:
The estimate of how much work the project will take, expressed on oxolotl's `xs` to `xxl` scale.

**Risk**:
The assessment of what a defect would cost the project, expressed as `low`, `medium` or `high`.

**Stage**:
A milestone in project setup that is reached when its required decisions, documents or settings
are in place.

**Decision**:
A record of a project choice and the reasons for it, including the alternatives considered
where relevant. An architecture decision record (ADR) is the customary form.

**Project Context**:
The project's recorded settings for work, such as its **Size**, **Risk**, principles, **Gates**
and **Skill Mappings**.

**Skill Mapping**:
The project's choice of an agent skill for a purpose such as shaping a **Feature**, implementing a
**Story** or performing a **Review**.

### Planning work

**Work Item**:
An **Epic**, **Feature**, **Story**, **Bug** or **Todo** recorded in the **Work Store**.

**Work Store**:
The project's source for **Work Items** and **Debt** records.

**Document Store**:
The project's source for reference material such as the **North Star**, **Sizing** assessments
and **Raw Material**.

**Raw Material**:
The original inputs to a project, such as conversations, notes and source documents.

**Reference**:
A link from a **Work Item** to a document or **Decision** that the item rests on.

**Work Tree**:
The parent–child hierarchy of **Work Items**.

**Container**:
An **Epic** or **Feature** that groups related work in the **Work Tree**.

**Epic**:
A **Container** for a broad project outcome that can span multiple **Features**.

**Feature**:
A **Container** for a capability whose scope is described by its **Spec**.

**Spec**:
The description of the capability and expected behaviour recorded on a **Feature**.

**Unit**:
A **Story** or **Bug** whose outcome can be checked against its **Acceptance Criteria**.

**Story**:
A **Unit** that specifies a change to deliver.

**Bug**:
A **Unit** that describes behaviour that falls short of expectations and specifies the expected
behaviour.

**Acceptance Criterion**:
An observable condition for completing a **Story** or **Bug** that a **Verifier** can check against
the **Build**.

**Todo**:
A discrete **Work Item** to do now, from a due date or when a named event occurs.

**Debt**:
A recorded shortcoming with an impact, a way to resolve it and a trigger for bringing it to
someone's attention.

**Disposition**:
A triage decision about a **Work Item**, such as needing information, being ready for a human or
an agent, or being declined. An item without its own disposition inherits the nearest ancestor's.
_Avoid_: `triage` as the name of the field.

**Blocker**:
A **Work Item** that still prevents another item from proceeding because of a dependency on it.
The dependency can be declared on the waiting item or one of its ancestors.

**Frontier**:
The set of open **Stories** and **Bugs**, and open **Todos** with no future due date, that have no
unresolved **Blockers** and whose **Disposition** permits work. It also includes work that is ready
for a human.

### Delivery and review

**Maturity**:
How far an **Epic** or **Feature** has been broken down. It is `cut` when it contains a child
**Feature** or **Story**, and `raw` otherwise.

**Delivery**:
How far a **Story**, **Bug**, **Todo** or **Debt** has progressed through implementation and
**Review**, as determined by its **Build**, **Verdict** and any **Acceptance Criteria**.

**Delivered**:
The completion condition for a **Story**, **Bug**, **Todo** or **Debt**. An externally completed
item, a verified **Build**, or an implemented or closed record that requires no **Review** can
satisfy it.

**First Delivery**:
The milestone when a **Container** first has at least one **Unit** and every **Unit** below it is
**Delivered** or declined. It keeps the container settled as a **Blocker** when new work is added.

**Progress**:
The counts of **Units** by **Delivery** state and the counts of ticked and total
**Acceptance Criteria** for an item and its descendants. Declined units are excluded.

**Source State**:
The workflow state reported by the external tracker for a **Work Item** it owns.

**Build**:
The recorded result of implementing a **Story** or **Bug**, doing a **Todo** or resolving a
**Debt**.

**Builder**:
The agent that carries out a build **Step** and records its **Build**.

**Review**:
An independent assessment of a **Build** against its **Acceptance Criteria** and any other checks
in the **Verify Step**.

**Verifier**:
The agent that independently assesses a **Build** and records its **Verdict**.

**Verdict**:
The **Verifier**'s judgement on a specific **Build**, recorded as `verified` or `changes`.

**Evidence**:
A note showing how an **Acceptance Criterion** was met, such as a test that demonstrates the
expected behaviour.

**Review Finding**:
A problem found during **Review** outside the **Acceptance Criteria**. It is recorded in the
**Run Report** and leads to a `changes` **Verdict**.

**Overrule**:
A human's recorded decision about an individual **Acceptance Criterion**. Subsequent
verification preserves that decision.

**Gate**:
An executable project check, such as a test suite or architecture check, that determines whether
a condition passes.

### Running work

**Pipeline**:
The plan a **Run** follows. It specifies the **Steps** and their dependencies, who does the work,
the policy for **Fix Rounds** and the **Merge Gate**.

**Step**:
A reusable definition of one build, verify or fix operation in a **Pipeline**, including its
instructions and who performs it.

**Brief**:
The instructions and project context given to an agent for a **Task** or at the start of a
**Single Session**.

**Verify Step**:
The **Step** in which a **Verifier** reviews a **Build** and records the result.

**Run**:
One execution of a **Pipeline** for one or more selected records: **Stories**, **Bugs**, **Todos**
or **Debt**. A run works its records in the chosen order.

**Task**:
A concrete assignment in a **Run**, typically a single **Step** applied to a particular record.

**Task State**:
The state the **Runner** reports for a **Task**, expressed as `open`, `completed` or `failed`.

**Worker**:
The agent session that carries out a **Task** in a **Run**.

**Coordinator**:
The agent that drives a **Run** by starting ready **Tasks** and advancing the run after review.

**Personal Assistant (PA)**:
An optional external agent the user connects to oxolotl to check project status, receive **Run**
events and relay the user's answers to open questions.

**Runner**:
The service that starts and tracks **Runs**, their **Tasks** and agent sessions.

**Single Session**:
An agent session opened for one **Story**, **Bug**, **Todo** or **Debt**, outside a **Run**.

**Fix Round**:
One attempt to address findings from a **Review**, with a fix followed by another verification.

**Run Report**:
The record of work on one **Story**, **Bug**, **Todo** or **Debt** within a **Run**. It captures
**Review Findings**, how the work ended, and any criterion results, **Fix Rounds** and
**Task** measurements.

**Merge**:
The integration of a **Run**'s changes from its own branch into the branch it started from.

**Merge Gate**:
The **Pipeline** policy that assigns the **Merge** to either the **Run** or the user.

### Evolution (proposed)

**Evolution**:
The proposed process for using evidence across **Runs** to improve the **Factory** itself.

**Coach**:
The **Evolution** role that identifies recurring patterns and proposes **Candidates**. It draws
on **Work Item** history, **Run Reports** and other data about **Runs**.

**Retrospective**:
An analysis of several **Runs** to find recurring patterns that inform changes to the **Factory**.

**Candidate**:
A proposed single change to the **Factory** that can be measured against the current version.

**Promotion**:
The adoption of a **Candidate** so that the **Factory** uses it in future **Runs**.
