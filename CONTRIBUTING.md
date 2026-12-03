# Contributing

Use Node.js 24 or later. Run `npm ci` to install dependencies and `npm run verify`
before committing. Verification runs the type checker, linter and test suite.

To try the plugin in Orca, run `npm run deploy`: it copies what the plugin needs
into `deploy/`, loads that folder into Orca and starts the worker anew. Orca
reloads a development plugin's editor at every file change in the loaded folder,
so it loads this copy rather than the checkout you edit. The first deploy stops
with the command that approves the plugin.

To publish a release on npm, run `scripts/publish-npm.sh`. The wizard signs you in,
shows the package contents, publishes, and checks the registry and a fresh global
install.

Put tests under `test/`. The suite includes `test/architecture/`, which checks
component boundaries and technology neutrality.
