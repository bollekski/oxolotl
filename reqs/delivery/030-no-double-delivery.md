---
type: story
blocked_by: [delivery/010-delivery-command]
disposition: needs-info
---
# A lost response delivers nothing twice

## Goal
When the response of the delivery command is lost, the user learns the actual outcome and a
repeated request does not deliver the same version a second time.

## Context
Waits for open point 2 in `.oxolotl/open-points.md`: how to recover from a lost response without
delivering twice. The feature `delivery` holds the decisions so far. Once the user decides,
write the outcome, the context and the criteria here and remove `needs-info`.

## Why it fits a session
To be judged once the decision is made.

## Acceptance criteria
- [ ] After a lost response, a repeated request for the same revision reports the recorded outcome instead of starting the delivery command again
- [ ] `npm run verify` passes
