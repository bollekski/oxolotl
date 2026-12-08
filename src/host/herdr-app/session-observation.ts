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
  const agents = (await terminalsOf(hc, space)).filter(
    ({ status }) => typeof status === "string",
  );
  return Promise.all(
    agents.map(async ({ address, agent, status }) => {
      const terminal = await hc(["get", address, "--json"]);
      if (!isRecord(terminal) || typeof terminal.status_ms !== "number")
        throw changedAnswer(`hc get ${address}`, "status_ms");
      return {
        terminal: address,
        title:
          typeof terminal.title === "string" && terminal.title !== ""
            ? terminal.title
            : null,
        agent,
        state: observedState(status),
        stateStartedAt: terminal.status_ms,
        task: null,
      };
    }),
  );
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

/**
 * Follows `hc events` as long as the server runs. It ends when the core restarts; then a new
 * stream starts with a full snapshot (docs/herdr-facts.md, "Waiting for agents").
 */
async function followChanges(
  settings: HerdrObservationSettings,
  listeners: Listener[],
): Promise<never> {
  const spaces = new Map<string, string | null>();
  let delivered: Promise<unknown> = Promise.resolve();
  const heard = (line: string) => {
    delivered = delivered
      .then(() => deliver(settings.hc, spaces, listeners, line))
      .catch(settings.failed);
  };
  for (;;) {
    await settings.hcLines(["events", "--json"], heard).catch(settings.failed);
    await new Promise((resolve) => setTimeout(resolve, REFOLLOW_MS));
  }
}

async function deliver(
  hc: CliJson,
  spaces: Map<string, string | null>,
  listeners: Listener[],
  line: string,
): Promise<void> {
  const news: unknown = JSON.parse(line);
  if (!isRecord(news))
    throw changedAnswer("hc events", "a JSON object per line");
  if (Array.isArray(news.terminals)) {
    for (const terminal of news.terminals)
      if (isRecord(terminal) && typeof terminal.address === "string")
        spaces.set(terminal.address, spaceOf(terminal));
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
  const change: StateChange = {
    terminal: event.terminal,
    workspace: await knownSpace(hc, spaces, event.terminal),
    state: observedState(status),
  };
  for (const listener of listeners) await listener(change);
}

async function knownSpace(
  hc: CliJson,
  spaces: Map<string, string | null>,
  terminal: string,
): Promise<string | null> {
  const known = spaces.get(terminal);
  if (known !== undefined) return known;
  const space = spaceOf(await hc(["get", terminal, "--json"]));
  spaces.set(terminal, space);
  return space;
}

function spaceOf(terminal: unknown): string | null {
  const labels = isRecord(terminal) ? terminal.labels : undefined;
  const space = isRecord(labels) ? labels[spaceLabel] : undefined;
  return typeof space === "string" ? space : null;
}
