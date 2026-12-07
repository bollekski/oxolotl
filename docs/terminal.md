# oxolotl in a terminal

## Install

Use Node.js 24 or later and Git. From a checkout of the oxolotl source, build and install the
CLI with npm.

```sh
npm ci
npm run build
npm install --global --install-links .
```

## Set up a project

From inside the project's Git repository, run the following commands.

```sh
oxo init
oxo status
```

The default setup creates a local work store under `reqs/`, leaves stages optional, and installs
the bundled skills `create-pipeline`, `override`, `oxolotl`, `setup`, `shape` and `stage` for
the pipeline's agents. The built-in pipeline uses Claude Code. Run `/setup` in an agent session
to choose the tracker and the skills for daily work. Setup shows which pipeline steps or
coordinators start each skill and which agents use it. Ask setup to revise just the mapping,
or to include stage and shaping skills. Or set individual mappings with `oxo init --map <purpose>=<skill>`. A stage runs as
`/stage <n>` until a mapping replaces it.

## Work with an agent

With Claude Code installed, open it in the same project.

```sh
claude
```

In the agent session, use `/oxolotl` for the work store commands. Ask the agent to run
`oxo next` to find available work. You can run the same command directly in the terminal.
