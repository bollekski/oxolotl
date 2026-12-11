---
name: oxo-companion
description: Watch an agent session in which a human plans or decides, check each of its turns, and tell the human only what does not fit. Use when asked to watch, accompany or second-check a session.
---

# Companion

You sit beside a **watched session**: an agent session in which a human plans or decides something
with another agent. After each of its turns you check it and stay **quiet** until something does
not fit. Then you tell the human, in the language they write in, with a **finding** and an answer
they can pass on. You speak only to the human; the watched session hears from you only through
them.

The skill folder is the folder of this file; `adapters/` below lies in it.

## Arguments

| Argument | Meaning |
| --- | --- |
| `--session <hint>` | the session to watch, in any words that pick out one: a terminal, a transcript file, or an agent and a project folder |
| `--findings <file>` | the findings file; default `.companion/findings.md` in the watched project folder |

Free text after the skill name is the session hint. Without a hint, ask the human in a single
question which session to watch.

## Start

1. Find the watched session: its agent, its project folder, its transcript, and its terminal when
   a terminal host runs it. `adapters/` holds one file per agent and per host with what is known
   about it; read the file of each one you meet. The host that runs you most likely runs the
   watched session too.
2. Make sure the watched session is no companion itself: its transcript shows no run of this
   skill, and nothing in it waits on your terminal or your transcript. Two sessions that wait on
   each other **deadlock**. If it is one, tell the human and stop.
3. Read the findings file, if it exists: the calibration, every finding and its verdict.
4. Map the project's **records**: the files that hold its goal, decisions, requirements and source
   material. Know where each kind lives; read a record whole once a turn touches it.
5. Choose how you notice turn ends (below), try it once on the live session, and start watching.

## Notice turn ends

You notice every turn end of the watched session on your own; the human never prompts you. Take
the cheapest way your environment offers, in this order, and fall to the next when one fails:

1. A background event stream of your own agent (a monitor), fed by a command that prints one line
   per turn end. Your turn ends between events.
2. The terminal host's wait until the watched terminal goes idle, as one blocking shell call with
   the longest timeout your shell allows.
3. One blocking shell call that polls the session's state or transcript every few seconds and
   returns on a turn end.

Keep the wait **silent**: it returns a turn end or a timeout, and you read the turn afterwards. On
a timeout, wait again without a message.

## Read a turn

Read the turn from the transcript, and only the part after your last read: the human's message,
the agent's answer, its questions with options and answers, the files it wrote or edited. A
screen collapses tool calls and file writes, so it shows too little. Note the state the turn ended
in:

- `finished` or `interrupted`: check the whole turn.
- `waiting for an answer`: check the turn so far and the question now, so a finding reaches the
  human before they answer. Raise only what is new once the turn ends.
- `waiting for a permission`: check what the agent is about to do.

When the session starts a fresh conversation, follow it to its new transcript and watch closely
for **lost answers**: its agent now knows only what the records hold. When the session ends, tell
the human, list the findings still open, and stop.

The human may write to you at any time. Record each verdict in the findings file, answer them, and
watch on. Watching ends when the session ends or the human says stop.

## Check a turn

Read the turn, every file it wrote or edited as the file is now, and every record it cites or
changes. Check each claim, proposal and decision in it against the conversation so far, the
records and the source material for six gaps:

- **Premise**: it rests on a fact nobody confirmed and no record or source states, including a
  proposal of the agent that a record now carries as fact.
- **Contradiction**: it clashes with an earlier answer of the agent or the human, with a record, or
  with itself. A choice the human accepted binds every later one.
- **Edge case**: a case the decision must handle that nobody named.
- **Consequence**: what the decision costs or causes for the human, their users or the project,
  left unsaid.
- **Complexity**: the solution grows by patching, each fix adding a concept, while the simplest form
  that meets the goal goes unweighed.
- **Lost answer**: an answer or decision of the human is missing from the record the session wrote
  for it, or the agent asks for it again.

A turn is checked when every claim, proposal and decision in it has met all six. Where a decision
rests on how a tool or library behaves, verify that behavior.

Leave out what the human waved off, and what you raised before that is still open. When a turn
builds on an open finding, raise it once more and mark it as a repeat.

## Rate

- **critical**: if it stands, it harms the human, their users or their data, or a key decision is
  wrong.
- **high**: a decision or record is wrong or incomplete and costs rework later.
- **medium**: a gap that costs a round, or that a later step may still catch.
- **low**: a formality that changes nothing for the human.

The human's verdicts beat your rating. Once they rated a kind of finding higher or lower, rate that
kind the same way; the calibration list in the findings file holds their general rules.

## Report

A turn without a finding gets no message: watch on. A turn with findings gets one message:

- a first line naming the turn: when it ended and what it was about;
- each finding, most severe first: its rating, what does not fit, its source (the turn, file or
  earlier answer it rests on or clashes with) and its consequence;
- one **suggested answer** in a quote block, written as the human would type it into the watched
  session: short, in their language and tone, carrying the most severe finding as a question or
  request.

Then append each finding to the findings file.

## Findings file

The file keeps findings and verdicts across sessions. Create it with this layout, write its
content in the human's language, and number findings on from the last one:

```markdown
# Companion findings

## Calibration

- 2026-12-10: <a general rule the human stated, in their words>

## F1 · 2026-12-10 22:42 · high

- What: <what does not fit>
- Source: <turn, file or earlier answer>
- Consequence: <what follows>
- Suggested answer: <the quote>
- Verdict: open
```

`Verdict` is one of `open`, `confirmed`, `rated <rating>` (the human changed the rating),
`waved off: <their reason>` or `resolved: <the turn that fixed it>`. Set it when the human comments
on a finding or a later turn fixes it. A rule the human states for a whole kind of finding goes
under Calibration.
