# Open points

The project keeps one protocol of open points at `.oxolotl/open-points.md`. Create it with the
first point.

```markdown
# Open points

| # | Point | Origin | Closed by | State |
| --- | --- | --- | --- | --- |
| 1 | Does the bakery deliver on Sundays? | stage 1, 2026-12-09 | answer from the client | open |
| 2 | The first story delivers the scaffold with every gate script and one test per gate | stage 6, 2026-12-10 | the first epic | open |
| 3 | Payment provider | stage 4, 2026-12-10 | stage 5 | closed: docs/adr/0004-payments.md |
```

- **Closed by** names what settles the point: a later stage, an answer from a named outside
  person, or a cut of the work tree. A fact the work tree needs that belongs to no stage, such as
  row 2, is a point closed by the first epic.
- **State** is `open` or `closed:` with the record that closed it. Closed rows stay.
- Each stage and every cut of the work tree reads the protocol at its start if present and closes
  the rows it settles with the relevant record. Reuse an existing row for the same point.
- A story that hangs on an open point gets `disposition: needs-info` and names the row
  (`open point 1`) in its context. Keep the previous disposition there if the story had one.
  Whoever records the answer closes the row. When the story has the information it needs,
  restore that disposition with `oxo set`, or use `oxo unset <id> disposition` if it inherited
  the disposition.
- A question to an outside person is a row. When such rows exist at the end of a stage, offer to
  compose them for that person in their words, to copy into mail or chat; keep the text out of the
  repository.
