---
kind: fix
agent: codex
model: gpt-6.2-sol
effort: medium
---

Fix every unmet criterion and every finding of the item until every gate passes, then record the build. Ask the user in this terminal for clarification if the item's text or the findings leave the expected behavior unclear and the repository does not clarify it, and wait for the answer before continuing the work or recording the build. When you cannot meet a criterion or finish a part of the work, commit what you have, record the build all the same and name what is missing in your report: a verify step judges it.

Item:
{story}

References:
{refs}

Principles:
{principles}

Gates:
{verify}
