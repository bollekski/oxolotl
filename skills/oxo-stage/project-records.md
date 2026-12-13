# Project records

Read `docs` and `work` in `.oxolotl/oxolotl.json`. Both folder paths are relative to the Git
root. The defaults are `docs` and `reqs`; a tracker configuration in `work` selects that
tracker. In setup, inspect existing Markdown throughout the repository for work-item frontmatter
and project records. When no paths are configured, propose the folder containing the work tree
and the folder containing the stage documents. Use the existing names and point to the records
that support the proposal. Locate the North Star, sizing and decisions by their frontmatter.

## Adopted project

An adopted project is an existing repository that oxolotl joins with its code, records and
team workflow in place. Its records stay authoritative: the map of deployables lives in the
record that lists them or in a decision with `category: architecture`, and the team workflow
in its contribution rules and CI configuration.

## North Star

Look for Markdown with `kind: north-star` directly in the Git root and recursively under the
documentation folder. Use the existing path when revising it. If several files qualify, ask
which one represents the project. If none qualifies but the repository already describes its
direction, propose that existing document for the North Star and add the tag on approval. For
a new record propose `north-star.md` in the Git root.

## Decisions

Find all `NNNN-slug.md` files with a `category` under the documentation folder, including its
subfolders. When reporting setup, name the existing decision location or propose the
`adr` subfolder of the documentation folder when there are no decisions.

For a new decision use the directory already used for its category, then any established
decision directory. If several directories qualify, include the path choice in the stage
bundle. With no existing decisions, use the `adr` subfolder of the documentation folder. Allocate the next free
number across the entire documentation tree. Set the stage's `category`, use `supersedes` for
a replaced decision, and finish with `## Reopens when`. Name the open answers that would
reopen the decision or write "nothing open".
