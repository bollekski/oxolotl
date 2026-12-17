# Adopt an existing project

An [adopted project](../oxo-stage/project-records.md#adopted-project) keeps its code, records and team workflow. Setup draws a map, not
a survey: a service gets traced in depth when a feature touches it.

## Draw the map

Read the workspace, build and deployment manifests, the README and existing architecture
records. List each deployable, workers and scheduled jobs included, with its source path and
the command that builds and tests it locally. Name groups that share a convention and their
exceptions. Note how CI selects affected services. Each entry cites a repository path; an
entry without one is a gap.

## Read the team workflow

Read contribution instructions, ownership files, review templates and CI configuration.
Settle with the user what they leave open:

- who uses oxolotl first and where requirements stay authoritative,
- how a pasted feature or an issue reaches the work store,
- which branch a run targets, and which checks and approvals precede a merge.

## Confirm

Write one message into the chat, as the guide's [questions](../oxo-operator/guide.md#questions)
describe: the parts you found, each with how it is built and tested; how a feature becomes work
today; what you could not find; and the file you will record this in. "Map" and "gap" are your
words, so the message names the parts and what is missing. Then ask whether it is right and
apply the user's corrections. With approval, record the map in the existing record that lists the
deployables, or as a decision with `category: architecture` that cites its sources, and track
each gap as an [open point](../oxo-operator/open-points.md). On a repeat visit, recheck what changed since
the recorded map.

Done when every deployable has a source path and a build and test command or a named gap, and
the user has confirmed, from the message in the chat, how a feature enters the work store.
