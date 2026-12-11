# Stage 1: North Star

- **Before:** show the working slogan once, in the user's language, unless this session showed
  it already. Its sense: agents do what they are told, not what is meant, so thinking a little
  longer now is faster and cheaper than correcting later. Example wording: "Agents do what you
  say, not what you mean. Invest a little more time and meat tokens now: it gets you there faster
  and saves time and tech tokens."
- **Open:** what the user has in mind themselves for the project.
- **Read:** the supplied material, an existing `north-star.md`, the README, `docs/` and the
  decisions under `docs/adr/`.
- **Ask:** the problem, who has it, their current workflow, the desired outcome, the scope and
  hard limits, and how they would recognize success.
- **Write:** `north-star.md` in the Git root, in a few lines: the problem, for whom, the goal
  with its success criteria, the scope and the hard limits. Of each sentence ask which decisions
  across the whole project it should guide. A sentence that binds only one feature goes into that
  feature's requirement or decision, or, while the feature does not exist yet, into the open
  points, closed by the cut of the work tree; an open question goes into the open points too.
  The file opens with `kind: north-star` in its frontmatter, names the source document IDs in
  `sources` when you drew from recorded material, and quotes the user's original request
  verbatim under `## Original request`; a revision keeps that section as written.
- **Revise:** for an existing north star, propose the sentences that bind only one feature in one
  bundle, each with its target; move each one only after the user's yes. When the project's
  direction changes, update the north star.
