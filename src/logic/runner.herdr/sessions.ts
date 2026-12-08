import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { promisify } from "node:util";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import {
  type AgentSessions,
  type SessionLaunch,
  SessionNewsLost,
  type SessionState,
  type Workspace,
  type WorktreeRequest,
} from "../agent-sessions.contract/index.ts";
import { RunnerError } from "../runner.contract/index.ts";
import { agentArgv, isStartedAgent, startedAgents } from "./agent-command.ts";
import { changedAnswer, type Hc, HcRefusal, isRecord, stringAt } from "./hc.ts";

// The primitives of the shared task graph on herdr-core (docs/herdr-facts.md): a session is a
// terminal of the core, addressed as `t<n>`; HC_TERMINAL_ID names the terminal a process runs in.

/** The labels of a terminal that name the agent catalog's agent it runs, its model and effort. */
export const launchLabel = {
  agent: "oxo.agent",
  model: "oxo.model",
  effort: "oxo.effort",
} as const;

/** How a session relates to the terminal that starts it. */
export type Kinship =
  /** A worker: the starting terminal's child, whose news `hc wait --children` reports. */
  | "child"
  /** A coordinator or a single session, which outlives the shell that started it. */
  | "own";

export type HerdrSessions = AgentSessions & {
  /** Starts an agent session as a child of this terminal or on its own. */
  launch(launch: SessionLaunch, kinship: Kinship): Promise<string>;
  /** The terminal as hc reports it; null when hc knows no terminal of the address. */
  terminal(session: string): Promise<Record<string, unknown> | null>;
};

type SessionSettings = {
  hc: Hc;
  agents: AgentCatalog;
  repoDir: string;
  /** The folder new worktrees go into. */
  worktreesDir: string;
};

const exec = promisify(execFile);

export function createHerdrSessions(settings: SessionSettings): HerdrSessions {
  const { hc } = settings;
  const terminal = (session: string) => terminalOf(hc, session);
  const launch = (request: SessionLaunch, kinship: Kinship) =>
    launchSession(settings, request, kinship);
  return {
    ownSession,
    createWorktree: (request) => createWorktree(settings, request),
    startSession: (request) => launch(request, "child"),
    launch,
    terminal,
    prompt: async (session, text) => {
      await hc(["send", session, text, "--json"]);
    },
    states: async (sessions) =>
      new Map(
        await Promise.all(
          sessions.map(
            async (session) =>
              [session, stateOf(session, await terminal(session))] as const,
          ),
        ),
      ),
    waitForNews: (sessions, timeoutMs) => waitForNews(hc, sessions, timeoutMs),
  };
}

/** herdr-core sets the address of its terminal in every program it runs there. */
export function ownSession(): string {
  const address = process.env.HC_TERMINAL_ID;
  if (address === undefined || address === "") {
    throw new RunnerError(
      "no_runner_session",
      "This command runs in no runner session: HC_TERMINAL_ID is not set, so herdr cannot tell which agent session sends it. Run it in the herdr terminal of the run's coordinator or worker.",
    );
  }
  return address;
}

// The app's own worktree dialog runs plain git (docs/herdr-facts.md, "Worktrees and spaces").
async function createWorktree(
  { repoDir, worktreesDir }: SessionSettings,
  { item, base }: WorktreeRequest,
): Promise<Workspace> {
  const branch = `run/${item}`;
  const path = join(worktreesDir, `run-${item.replaceAll("/", "-")}`);
  try {
    await exec("git", [
      "-C",
      repoDir,
      "worktree",
      "add",
      "-b",
      branch,
      path,
      base,
    ]);
  } catch (error) {
    throw new RunnerError(
      "worktree_failed",
      `git worktree add -b ${branch} ${path} ${base} failed: ${error instanceof Error ? error.message : String(error)}. Remove the branch or folder of an earlier run, or start from another base.`,
      { cause: error },
    );
  }
  return { path, branch };
}

/**
 * The session goes into a tab of its own in the space of the starting terminal, so the app shows it
 * (docs/herdr-facts.md, "Starting an agent"); a starting terminal without a space leaves it hidden.
 */
async function launchSession(
  { hc, agents }: SessionSettings,
  { workspace, agent, model, effort, prompt }: SessionLaunch,
  kinship: Kinship,
): Promise<string> {
  const name = agents.agentSkills(agent ?? defaultAgent).name;
  if (!isStartedAgent(name)) {
    throw new RunnerError(
      "agent_not_started",
      `The herdr runner starts ${startedAgents.join(" and ")}, not ${name}. Choose one of them for the step.`,
    );
  }
  const space = await ownSpace(hc);
  const answer = await hc([
    "run",
    "--bg",
    "--json",
    "--cwd",
    workspace,
    ...(kinship === "child" ? ["--no-notify"] : ["--no-parent"]),
    ...(space === null
      ? []
      : [
          "--label",
          `herdr.space=${space}`,
          "--label",
          `herdr.tab=oxo-${randomUUID().slice(0, 8)}`,
        ]),
    ...launchLabels(name, model, effort),
    "--",
    ...agentArgv(
      {
        agent: name,
        model,
        effort,
        prompt: agents.inSkillSyntax(name, prompt),
      },
      process.env.PATH,
    ),
  ]);
  return stringAt(answer, "address", "run");
}

/** The labels that name the agent, model and effort the session started with. */
function launchLabels(
  agent: string,
  model: string | null,
  effort: string | null,
): string[] {
  const labels: [string, string | null][] = [
    [launchLabel.agent, agent],
    [launchLabel.model, model],
    [launchLabel.effort, effort],
  ];
  return labels.flatMap(([key, value]) =>
    value === null ? [] : ["--label", `${key}=${value}`],
  );
}

/** The agent a launch without one starts. */
export const defaultAgent = "claude";

async function ownSpace(hc: Hc): Promise<string | null> {
  const address = process.env.HC_TERMINAL_ID;
  if (address === undefined || address === "") return null;
  const labels = (await terminalOf(hc, address))?.labels;
  const space = isRecord(labels) ? labels["herdr.space"] : undefined;
  return typeof space === "string" ? space : null;
}

async function terminalOf(
  hc: Hc,
  session: string,
): Promise<Record<string, unknown> | null> {
  try {
    const answer = await hc(["get", session, "--json"]);
    if (!isRecord(answer)) throw changedAnswer("get", "a terminal");
    return answer;
  } catch (error) {
    if (error instanceof HcRefusal && error.code === "not_found") return null;
    throw error;
  }
}

/**
 * A live agent reports `status.state` working, done, idle, blocked or error (docs/herdr-facts.md,
 * "Waiting for agents"). Before its first report, and right after a dialog, the status is null;
 * an agent idle at turn 0 has not taken its first prompt yet. Both count as working.
 */
export function stateOf(
  session: string,
  terminal: Record<string, unknown> | null,
): SessionState {
  if (terminal === null)
    return { kind: "ended", reason: `herdr-core knows no terminal ${session}` };
  if (terminal.state === "finished")
    return { kind: "ended", reason: endOf(terminal) };
  if (terminal.state !== "live")
    throw changedAnswer(
      "get",
      `a known terminal state (got ${String(terminal.state)})`,
    );
  const { status, turn } = terminal;
  if (status === undefined || status === null) return { kind: "working" };
  if (!isRecord(status)) throw changedAnswer("get", "an agent status");
  switch (status.state) {
    case "working":
      return { kind: "working" };
    case "done":
    case "idle":
      if (typeof turn !== "number") throw changedAnswer("get", "a turn number");
      return turn === 0 ? { kind: "working" } : { kind: "idle", turn };
    case "blocked":
    case "error":
      if (typeof turn !== "number") throw changedAnswer("get", "a turn number");
      return { kind: "blocked", turn, reason: reasonOf(status) };
    default:
      throw changedAnswer(
        "get",
        `a known status.state (got ${String(status.state)})`,
      );
  }
}

function endOf(terminal: Record<string, unknown>): string {
  if (typeof terminal.exit_code === "number")
    return `its program exited with code ${terminal.exit_code}`;
  return `its program was ${String(terminal.reason ?? "ended")}${typeof terminal.signal === "number" ? ` (signal ${terminal.signal})` : ""}`;
}

function reasonOf(status: Record<string, unknown>): string {
  const said = [status.state, status.kind, status.msg].filter(
    (part) => typeof part === "string" && part !== "",
  );
  return said.join(": ");
}

/**
 * `hc wait --children any` from the coordinator's terminal returns on the next news of its
 * children; with no child working it returns at once, so the rest of the timeout passes here. A
 * restart of the core fails it with `unavailable` (docs/herdr-facts.md, "Waiting for agents").
 */
async function waitForNews(
  hc: Hc,
  sessions: string[],
  timeoutMs: number,
): Promise<void> {
  const started = performance.now();
  if (sessions.length > 0) {
    let answer: unknown;
    try {
      answer = await hc([
        "wait",
        "--children",
        "any",
        "--timeout",
        String(Math.max(1, Math.ceil(timeoutMs / 1000))),
        "--json",
      ]);
    } catch (error) {
      if (error instanceof HcRefusal && error.code === "unavailable")
        throw new SessionNewsLost(error.message, { cause: error });
      throw error;
    }
    if (heardNews(answer)) return;
  }
  const rest = timeoutMs - (performance.now() - started);
  if (rest > 0) await new Promise((resolve) => setTimeout(resolve, rest));
}

function heardNews(answer: unknown): boolean {
  if (isRecord(answer)) {
    if (answer.reason === "message") return true;
    if (answer.reason === "timeout") return false;
    if (answer.reason === "children" && Array.isArray(answer.children))
      return answer.children.length > 0;
  }
  throw changedAnswer("wait", "a message, a timeout or a children array");
}
