---
type: story
blocked_by: [delivery/010-delivery-command, delivery/020-checked-revision, delivery/030-no-double-delivery]
disposition: ready-for-human
---
# Deliver famOS and confirm it from the phone

## Goal
The example of the feature `delivery` runs with famOS and a real delivery, and the story records
what it showed.

## Context
The feature `delivery` holds the decisions and the example. famOS is an existing project with
its own delivery command (`famOS --deploy`); it serves the delivered version in the user's
tailnet. Setting famOS up with oxolotl, including its `deliver` setting, is a prerequisite
outside this repository.

- Stories 010–030 were checked against fake commands; this story checks the same with a real
  delivery.

## Why it fits a session
One guided trial with the user; no code unless the trial finds a defect, which becomes a bug.

## Acceptance criteria
- [ ] The user starts the delivery of famOS from the host's app on their phone; the reported address opens famOS on the phone
- [ ] The user confirms the delivery; the project shows it as confirmed with the time
- [ ] A delivery made to fail (for example an unchecked revision or a failing delivery command) shows its cause and cannot be confirmed
- [ ] The story records each result with its date
