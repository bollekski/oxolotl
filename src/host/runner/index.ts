import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import {
  cliName,
  name as productName,
} from "../../cross-cutting/product.model/index.ts";
import { createJsonRunStore } from "../../data/run-store.json/index.ts";
import { createBuiltinAgentCatalog } from "../../logic/agent-catalog.builtin/index.ts";
import { type Runner, RunnerError } from "../../logic/runner.contract/index.ts";
import {
  createHerdrRunner,
  createHerdrSessions,
} from "../../logic/runner.herdr/index.ts";
import { createOrcaRunner } from "../../logic/runner.orca/index.ts";
import { createTaskGraph } from "../../logic/task-graph/index.ts";
import { splitBeside } from "../herdr-app/index.ts";
import { userModelsFile } from "../user-settings.json/index.ts";

/** What oxolotl knows of the agents it starts. */
export const agentCatalog = createBuiltinAgentCatalog(userModelsFile);

/**
 * The runner of the terminal the CLI runs in: herdr-core and Orca each name their terminal to every
 * process in it (docs/herdr-facts.md, "Address and environment"; docs/orca-facts.md). A herdr
 * terminal opened inside an Orca terminal inherits Orca's variables, so herdr's goes first.
 */
export function runnerFor(dir: string): Runner {
  if (isSet(process.env.HC_TERMINAL_ID)) return herdrRunner(dir);
  // Orca terminals put the CLI on PATH (docs/orca-facts.md, "Plugin worker").
  if (isSet(process.env.ORCA_TERMINAL_HANDLE)) return orcaRunner(dir, "orca");
  return absentRunner;
}

export function orcaRunner(dir: string, cli: string): Runner {
  return createOrcaRunner({ cli, repoDir: dir, agents: agentCatalog });
}

// herdr keeps no task graph, so the shared one carries the runs over herdr's sessions.
function herdrRunner(dir: string): Runner {
  const sessions = createHerdrSessions({
    cli: "hc",
    repoDir: dir,
    worktreesDir: join(homedir(), ".herdr", "worktrees", basename(dir)),
    agents: agentCatalog,
  });
  const graph = createTaskGraph({
    sessions,
    store: createJsonRunStore({ dir: runStoreDir(dir) }),
  });
  return createHerdrRunner({
    sessions,
    graph,
    split: splitBeside,
    agents: agentCatalog,
  });
}

function isSet(value: string | undefined): value is string {
  return value !== undefined && value !== "";
}

/** Shared by the project and every worktree of its runs (docs/components.md, "run-store"). */
function runStoreDir(dir: string): string {
  const common = execFileSync(
    "git",
    ["rev-parse", "--path-format=absolute", "--git-common-dir"],
    { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  ).trim();
  return join(common, productName, "runs");
}

const noRunner = () =>
  new RunnerError(
    "no_runner",
    `This terminal belongs to no runner: neither HC_TERMINAL_ID (a terminal of the herdr app) nor ORCA_TERMINAL_HANDLE (an Orca terminal) is set. Run ${cliName} in a terminal of the herdr app or of Orca.`,
  );

/** Outside any runner's terminal every runner call refuses, naming the runners there are. */
const absentRunner: Runner = {
  name: "none",
  create: () => Promise.reject(noRunner()),
  runBranch: () => {
    throw noRunner();
  },
  runOf: () => Promise.reject(noRunner()),
  coordinatorClosed: () => Promise.reject(noRunner()),
  runsOf: () => Promise.reject(noRunner()),
  tasksOf: () => Promise.reject(noRunner()),
  taskExecutions: () => Promise.reject(noRunner()),
  userMessages: () => Promise.reject(noRunner()),
  ownSession: () => {
    throw noRunner();
  },
  addTasks: () => Promise.reject(noRunner()),
  readyTasks: () => Promise.reject(noRunner()),
  startWorker: () => Promise.reject(noRunner()),
  waitForWorkers: () => Promise.reject(noRunner()),
  finishTask: () => Promise.reject(noRunner()),
  askCoordinator: () => Promise.reject(noRunner()),
  answerQuestion: () => Promise.reject(noRunner()),
  launchCompanion: () => Promise.reject(noRunner()),
  launchAgent: () => Promise.reject(noRunner()),
  launchAgentInWorktree: () => Promise.reject(noRunner()),
  installedAgents: () => Promise.reject(noRunner()),
  coordinatorWait: () => {
    throw noRunner();
  },
  startCoordinator: () => Promise.reject(noRunner()),
  defaultAgent: "claude",
};
