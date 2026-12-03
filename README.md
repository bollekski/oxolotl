<p align="center">
  <img src="docs/brand/logo.jpeg" alt="oxolotl" width="320">
</p>

This is an early release with possible breaking changes, and feedback is welcome.

<h3 align="center"> :) </h3>

≽(• ‿ •)≼

oxolotl is a software factory inside [Orca](https://github.com/stablyai/orca). It carries a
software project from raw material (conversations, notes, documents) to reviewed, shipped code:
it clarifies the problem, sizes the project, records the decisions on architecture, stack and
rules, breaks the work into epics, features and stories, and lets AI agents build, test and
review them. The human decides what only a human can decide.

The project is visible at a glance: a map of branches and leaves, with work at the leaves and
agents shown where they work. Quality is proven, not trusted: every delivery is checked against
its acceptance criteria by someone other than its builder.

<!--
Media of the map, hidden until the files exist. Put them under docs/media/ and remove this
comment's markers:

<p align="center">
  <img src="docs/media/map-run.gif" alt="A story starts and its agents appear on the map" width="800">
</p>
<p align="center">
  <img src="docs/media/map.png" alt="The map of a project: epics, features and stories" width="800">
</p>
-->

## Install

You need [Orca](https://github.com/stablyai/orca). Install oxolotl from Orca's community plugin
catalog and approve it when Orca asks: under Settings → Plugins → Add marketplace, add
`https://github.com/stablyai/orca-community-plugins.git` with ref `main` once, then install
oxolotl from it. That is the only step: the plugin brings its own command
line, which runs on Orca's runtime, so you need neither Node.js nor npm.

### Optional: the command line in your own terminal

To use oxolotl from your own terminal, install the `oxo` command with npm (Node.js 24 or
later):

```sh
npm install -g oxolotl
oxo --help
```

The npm package also carries the skills for single agent sessions. See
[oxolotl in a terminal](docs/terminal.md).

## First run

1. In Orca, open the workspace of your project, a Git repository, and click **oxolotl** in the
   status bar. The oxolotl editor opens.
2. A project that is not set up yet shows **Start setup**. Click it. An agent session opens and
   asks for the skillset and where your work lives: as files in the repo, or in an issue
   tracker. It writes the North Star and sizes the project, and the sizing recommends the
   further stages. When setup is done, the editor shows the map.
3. On the map, select a story and click **Start**. Choose **Run** and click **Start run**. Agents
   build, test and review the story; the map shows where they work.

With GitHub as the issue tracker, sign in before setup:

```sh
gh auth login
```

## Settings

Setup writes the project settings to `.oxolotl/oxolotl.json`. You never have to edit this file;
change it only when you want to adjust what setup chose. Commit it with your project.

## Security

The agents of a run work with your rights as a user: your file system, your network, your Git
and GitHub credentials (for example `gh auth token` and `git push`). oxolotl does not restrict
them. Start runs only in projects whose content you trust.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
