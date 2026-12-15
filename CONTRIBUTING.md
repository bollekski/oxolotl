# Contributing

Use Node.js 24 or later. Run `npm ci` to install dependencies and follow the
[commit checks](AGENTS.md#gates).

To try the plugin in Orca, run `npm run deploy`: it copies what the plugin needs
into `deploy/`, loads that folder into Orca and starts the worker anew. Orca
reloads a development plugin's editor at every file change in the loaded folder,
so it loads this copy rather than the checkout you edit. The first deploy stops
with the command that approves the plugin.

A pushed tag `vX.Y.Z` publishes that version on npm: `.github/workflows/publish-npm.yml`
checks out the commit of `main` below the tag's release commit, checks that the tag matches
`package.json`, runs `npm run verify` and publishes through npm's trusted publishing, without a
token or one-time password. To publish by hand instead, run `scripts/publish-npm.sh`. The wizard
signs you in, shows the package contents, publishes, and checks the registry and a fresh global
install.

To list a release in Orca's community plugin catalog, run `scripts/publish-catalog.sh`. The
wizard tags a release commit on top of `main`, pushes the tag, waits for the listing and walks you
through installing from the catalog. Orca installs the tag's files as they are, so the release
commit holds only what the plugin needs, listed in `scripts/release-tree.ts`, and
`build/editor.ts`, which `main` keeps out of Git. Add a file there when the plugin reads it at run
time or the README links to it.

Agents working on this repo read the skills from `.claude/skills/` and `.agents/skills/`.
Link them to `skills/` locally; Git ignores the links, because Orca's plugin catalog refuses a
tree with symlinks:

```sh
for dir in .claude/skills .agents/skills; do
  mkdir -p "$dir"
  for skill in skills/*/; do ln -sfn "../../$skill" "$dir/$(basename "$skill")"; done
done
```

Put tests under `test/`. The suite includes `test/architecture/`, which checks
component boundaries and technology neutrality.
