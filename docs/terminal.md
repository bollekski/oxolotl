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
the bundled skills for the pipeline's agents and prints the paths it wrote.
Use `oxo skills remove` to remove those skill files while keeping edits and personal files. The
built-in pipeline uses Claude Code. Run `/oxo-setup` in an agent session to talk through what
you want to achieve with a new or existing project. Use `/oxo-setup factory` to configure
automated runs. For skill mappings, the operator shows which pipeline steps or coordinators
start each skill and which agents use it. You can ask to revise just the mapping or to include
stage and shaping skills. Or set individual mappings with
`oxo init --map <purpose>=<skill>`. A stage runs as `/oxo-stage <n>` until a mapping replaces it.

## Work with an agent

With Claude Code installed, open it in the same project.

```sh
claude
```

In the agent session, use `/oxolotl` for the work store commands. Ask the agent to run
`oxo next` to find available work. You can run the same command directly in the terminal.
