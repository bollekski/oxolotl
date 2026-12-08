// The agents and terminals of the herdr app's spaces (docs/herdr-facts.md): herdr-core carries
// each terminal's space in its label `herdr.space`, reports an agent's status in `hc ls` and
// `hc get`, and streams each change through `hc events`; the app brings a terminal to the front.
import {
  type ObservedAgent,
  type ObservedState,
  type SessionObservation,
  SessionObservationError,
  type StateChange,
  type TerminalLines,
} from "../../logic/session-observation.contract/index.ts";
import {
  type CliJson,
  type CliLines,
  changedAnswer,
  HerdrRefusal,
  isRecord,
} from "./cli.ts";

/** The label herdr-core gives each terminal of a space: the space's id. */
export const spaceLabel = "herdr.space";

/** How long the observation waits before it follows `hc events` again after it ended or failed. */
const REFOLLOW_MS = 1_000;

type Listener = (change: StateChange) => void | Promise<void>;

export type HerdrObservationSettings = {
  hc: CliJson;
  app: CliJson;
  /** Runs `hc` for a stream of lines, as `hc events` prints them. */
  hcLines: CliLines;
  /** Hears why following the agents' changes failed; the observation tries again. */
  failed(error: unknown): void;
};

export function createHerdrSessionObservation(
  settings: HerdrObservationSettings,
): SessionObservation {
  const { hc, app } = settings;
  const listeners: Listener[] = [];
  return {
    agents: (space) => refusable(() => agentsOf(hc, space)),
    terminals: (space) =>
      refusable(async () => ({
        terminals: (await terminalsOf(hc, space)).map(({ address }) => address),
        truncated: false,
      })),
    read: (terminal, lines) => refusable(() => readLines(hc, terminal, lines)),
    focus: (terminal) =>
      refusable(async () => {
        const answer = await app(["do", "agent.focus", "--terminal", terminal]);
        return isRecord(answer) && answer.ok === true;
      }),
    onStateChange(listener) {
      listeners.push(listener);
      if (listeners.length === 1) void followChanges(settings, listeners);
    },
  };
}

type Listed = { address: string; agent: string | null; status: unknown };

async function terminalsOf(hc: CliJson, space: string): Promise<Listed[]> {
  const answer = await hc([
    "ls",
    "--label",
    `${spaceLabel}=${space}`,
    "--json",
  ]);
  const terminals = isRecord(answer) ? answer.terminals : undefined;
  if (!Array.isArray(terminals)) throw changedAnswer("hc ls", "terminals");
  return terminals.map((terminal) => {
    if (!isRecord(terminal) || typeof terminal.address !== "string")
      throw changedAnswer("hc ls", "the address of a terminal");
    return {
      address: terminal.address,
      agent: typeof terminal.agent === "string" ? terminal.agent : null,
      status: terminal.status,
    };
  });
}

/** The terminals whose program reports a status: the agents, a shell reports none. */
async function agentsOf(hc: CliJson, space: string): Promise<ObservedAgent[]> {
  const listed = (await terminalsOf(hc, space)).filter(
    ({ status }) => typeof status === "string",
  );
  const agents = await Promise.all(
    listed.map(({ address, agent }) => agentIn(hc, address, agent)),
  );
  return agents.filter((agent) => agent !== null);
}

/**
 * The agent of the terminal as one `hc get` record has it, so state and timestamp belong
 * together; null when the terminal ended or vanished after `hc ls` listed it.
 */
async function agentIn(
  hc: CliJson,
  address: string,
  agent: string | null,
): Promise<ObservedAgent | null> {
  let terminal: unknown;
  try {
    terminal = await hc(["get", address, "--json"]);
  } catch (error) {
    if (error instanceof HerdrRefusal && error.code === "not_found")
      return null;
    throw error;
  }
  if (!isRecord(terminal))
    throw changedAnswer(`hc get ${address}`, "a terminal record");
  const state = stateOf(terminal);
  if (state === null) return null;
  if (typeof terminal.status_ms !== "number")
    throw changedAnswer(`hc get ${address}`, "status_ms");
  return {
    terminal: address,
    title:
      typeof terminal.title === "string" && terminal.title !== ""
        ? terminal.title
        : null,
    agent,
    state,
    stateStartedAt: terminal.status_ms,
    task: null,
  };
}

/**
 * The agent's state in a terminal record of `hc get` or of the snapshot of `hc events`; null
 * when the terminal finished or its program reports no status.
 */
function stateOf(terminal: Record<string, unknown>): ObservedState | null {
  if (terminal.state === "finished") return null;
  const status = isRecord(terminal.status) ? terminal.status.state : undefined;
  return status === null || status === undefined ? null : observedState(status);
}

/**
 * herdr's status of an agent: `blocked` asks the user; `done` ended a turn the user has not
 * looked at, `idle` one they have.
 */
function observedState(status: unknown): ObservedState {
  switch (status) {
    case "working":
    case "blocked":
    case "done":
      return status;
    case "idle":
      return "done";
    default:
      throw changedAnswer(
        "hc",
        `a known agent status (got ${JSON.stringify(status)})`,
      );
  }
}

async function readLines(
  hc: CliJson,
  terminal: string,
  lines: number,
): Promise<TerminalLines> {
  const answer = await hc([
    "read",
    terminal,
    "--json",
    "--lines",
    String(lines),
  ]);
  if (!isRecord(answer) || typeof answer.text !== "string")
    throw changedAnswer(`hc read ${terminal}`, "text");
  const all = answer.text.split("\n");
  if (all.at(-1) === "") all.pop();
  const newest = all.slice(-lines);
  return {
    lines: newest,
    truncated: newest.length < all.length || answer.complete === false,
  };
}

/** herdr's refusal becomes the contract's error with herdr's message. */
async function refusable<Answer>(call: () => Promise<Answer>): Promise<Answer> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof HerdrRefusal)
      throw new SessionObservationError(error.message, { cause: error });
    throw error;
  }
}

/** What the observation knows of a terminal: its space and its agent's state, null for none. */
type KnownTerminal = { space: string | null; state: ObservedState | null };

/** The terminals the observation knows; null before the first snapshot. */
type Known = { terminals: Map<string, KnownTerminal> | null };

/**
 * Follows `hc events` as long as the server runs. It ends when the core restarts; then a new
 * stream starts with a full snapshot, which the observation compares with what it knew and
 * reports each change of the gap (docs/herdr-facts.md, "Waiting for agents").
 */
async function followChanges(
  settings: HerdrObservationSettings,
  listeners: Listener[],
): Promise<never> {
  const known: Known = { terminals: null };
  let delivered: Promise<unknown> = Promise.resolve();
  const heard = (line: string) => {
    delivered = delivered
      .then(() => deliver(settings.hc, known, listeners, line))
      .catch(settings.failed);
  };
  for (;;) {
    await settings.hcLines(["events", "--json"], heard).catch(settings.failed);
    await new Promise((resolve) => setTimeout(resolve, REFOLLOW_MS));
  }
}

async function deliver(
  hc: CliJson,
  known: Known,
  listeners: Listener[],
  line: string,
): Promise<void> {
  const news: unknown = JSON.parse(line);
  if (!isRecord(news))
    throw changedAnswer("hc events", "a JSON object per line");
  if (Array.isArray(news.terminals)) {
    const snapshot = snapshotOf(news.terminals);
    const changes =
      known.terminals === null ? [] : changesBetween(known.terminals, snapshot);
    known.terminals = snapshot;
    for (const change of changes) await tell(listeners, change);
    return;
  }
  const event = news.params;
  if (!isRecord(event) || event.type !== "status") return;
  const data = isRecord(event.data) ? event.data.status : undefined;
  const status = isRecord(data) ? data.state : undefined;
  // A program that reports no status, such as a shell, is no agent.
  if (status === null || status === undefined) return;
  if (typeof event.terminal !== "string")
    throw changedAnswer("hc events", "the terminal of a status event");
  const terminal = event.terminal;
  const workspace = await spaceOfTerminal(hc, known, terminal);
  const state = observedState(status);
  known.terminals?.set(terminal, { space: workspace, state });
  await tell(listeners, { terminal, workspace, state });
}

async function tell(listeners: Listener[], change: StateChange): Promise<void> {
  for (const listener of listeners) await listener(change);
}

/** Each terminal of a snapshot of `hc events`, which carries the records `hc get` answers. */
function snapshotOf(terminals: unknown[]): Map<string, KnownTerminal> {
  const snapshot = new Map<string, KnownTerminal>();
  for (const terminal of terminals) {
    if (!isRecord(terminal) || typeof terminal.address !== "string")
      throw changedAnswer(
        "hc events",
        "the address of a terminal in its snapshot",
      );
    snapshot.set(terminal.address, {
      space: spaceOf(terminal),
      state: stateOf(terminal),
    });
  }
  return snapshot;
}

/**
 * The agents whose state differs between what was known and a later snapshot. An agent that
 * ended or vanished in between finished its last turn: it is reported `done`, and the views
 * drop it when they read the agents again.
 */
function changesBetween(
  before: ReadonlyMap<string, KnownTerminal>,
  after: ReadonlyMap<string, KnownTerminal>,
): StateChange[] {
  const changes: StateChange[] = [];
  for (const [terminal, now] of after)
    if (now.state !== null && now.state !== before.get(terminal)?.state)
      changes.push({ terminal, workspace: now.space, state: now.state });
  for (const [terminal, then] of before)
    if (then.state !== null && (after.get(terminal)?.state ?? null) === null)
      changes.push({ terminal, workspace: then.space, state: "done" });
  return changes;
}

async function spaceOfTerminal(
  hc: CliJson,
  known: Known,
  terminal: string,
): Promise<string | null> {
  const listed = known.terminals?.get(terminal);
  if (listed !== undefined) return listed.space;
  return spaceOf(await hc(["get", terminal, "--json"]));
}

function spaceOf(terminal: unknown): string | null {
  const labels = isRecord(terminal) ? terminal.labels : undefined;
  const space = isRecord(labels) ? labels[spaceLabel] : undefined;
  return typeof space === "string" ? space : null;
}
