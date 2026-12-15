// What the map shows live, without DOM (harvested from the predecessor's map): the badge at a star,
// from a worker of a run that holds its story's task, from a single session or from an agent of the
// workspace whose focus is on it, with the host's state of its terminal; who works below a door; the
// agents of the workspace that stand at no star; the signs above the stars while the field zooms;
// and the peek's rhythm.
import type {
  AgentState,
  LiveWork,
  RunWorker,
  SessionsList,
  SingleSession,
  WorkspaceAgent,
} from "../../ui-facade.contract/index.ts";
import type { View } from "./model.ts";

/**
 * `answer` of `work.live` in the shape this editor draws, else null. The host reloads the editor on
 * its own while a worker keeps its code until a restart, so the two may disagree on the shape.
 */
export function readLiveWork(answer: unknown): LiveWork | null {
  if (!isRecord(answer)) return null;
  if (answer.kind === "no-workspace") return answer as LiveWork;
  return answer.kind === "live" &&
    isPart(answer.workers, "workers") &&
    isPart(answer.agents, "agents")
    ? (answer as LiveWork)
    : null;
}

/** `answer` of `sessions.list` in the shape this editor draws, else null, like readLiveWork. */
export function readSessions(answer: unknown): SessionsList | null {
  if (!isRecord(answer)) return null;
  if (answer.kind === "no-workspace") return answer as SessionsList;
  return isPart(answer, "sessions") ? (answer as SessionsList) : null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** A part of the answer: why it failed, or its list under the name of its kind, `list`. */
function isPart(part: unknown, list: string): boolean {
  if (!isRecord(part)) return false;
  if (part.kind === "error") return typeof part.cause === "string";
  const entries = part[list];
  return (
    part.kind === list && Array.isArray(entries) && entries.every(isRecord)
  );
}

/**
 * Everything live the map draws its badges from: the workers of runs, the single sessions, the host's
 * agents, and the ids of the stars. An agent whose focus names no star stands at none.
 */
export type LiveInputs = {
  workers: readonly RunWorker[];
  sessions: readonly SingleSession[];
  agents: readonly WorkspaceAgent[];
  stars: readonly string[];
};

/**
 * The inputs of the answers of `work.live` and `sessions.list`; a failed part, or no answer yet,
 * holds nobody.
 */
export function liveInputs(
  answer: LiveWork | { kind: "failed" } | null,
  sessions: SessionsList | { kind: "failed" } | null,
  stars: readonly string[],
): LiveInputs {
  const live = answer?.kind === "live" ? answer : null;
  return {
    workers: live?.workers.kind === "workers" ? live.workers.workers : [],
    sessions: sessions?.kind === "sessions" ? sessions.sessions : [],
    agents: live?.agents.kind === "agents" ? live.agents.agents : [],
    stars,
  };
}

/**
 * The badge of a star: an agent at work on it. `state` is the host's state of its terminal, null while
 * The host lists no agent in it; `agent` null when the host does not name its kind; `step` the step of a
 * run's worker, null for any other agent.
 */
export type Badge = {
  agent: string | null;
  terminal: string;
  state: AgentState | null;
  step: string | null;
};

/** An agent at work and the item it works on. */
type AtWork = Badge & { at: string };

/**
 * The agents at work, each at its item: an agent of the workspace at its focus, if that is a star,
 * then the single sessions, then the workers of runs, whose task says where they are. Workers come
 * last, newest last.
 */
function atWork(inputs: LiveInputs): AtWork[] {
  const { workers, sessions, agents } = inputs;
  const working = new Set(workers.map((worker) => worker.terminal));
  const single = new Set(sessions.map((session) => session.terminal));
  const shown = new Set(inputs.stars);
  const focused = agents.flatMap(
    ({ terminal, agent, state, focus }): AtWork[] =>
      terminal === null ||
      working.has(terminal) ||
      single.has(terminal) ||
      focus === null ||
      !shown.has(focus)
        ? []
        : [{ terminal, agent, state, step: null, at: focus }],
  );
  return [
    ...focused,
    ...sessionsAtWork(inputs, working),
    ...workers.map(({ story, ...worker }) => ({ ...worker, at: story })),
  ];
}

/**
 * Each single session whose agent the host lists, at the agent's focus, and until a turn names an item
 * at the one it started at.
 */
function sessionsAtWork(
  { sessions, agents, stars }: LiveInputs,
  working: ReadonlySet<string>,
): AtWork[] {
  const shown = new Set(stars);
  return sessions.flatMap(({ terminal, item, agent }): AtWork[] => {
    const listed = agents.find((other) => other.terminal === terminal);
    if (listed === undefined || working.has(terminal)) return [];
    const at = listed.focus ?? item;
    if (!shown.has(at)) return [];
    return [
      {
        terminal,
        agent: listed.agent ?? agent,
        state: listed.state,
        step: null,
        at,
      },
    ];
  });
}

/** The badge of the star `id`: the last agent at work on it, a run's worker before others; null when none is. */
export function badgeOf(inputs: LiveInputs, id: string): Badge | null {
  const found = atWork(inputs)
    .filter((worker) => worker.at === id)
    .at(-1);
  if (found === undefined) return null;
  const { at, ...badge } = found;
  return badge;
}

/** The kinds of the agents at work on an item below the door `id`, its own excluded. */
export function agentsUnder(inputs: LiveInputs, id: string): (string | null)[] {
  return atWork(inputs)
    .filter((worker) => worker.at.startsWith(`${id}/`))
    .map((worker) => worker.agent);
}

/** The most logos a door's sign of the agents below it shows; its text counts them all. */
const DOOR_LOGOS = 3;

/** The logos a door's sign shows for the kinds `agents` below it: each once, in order, at most `DOOR_LOGOS`. */
export function doorLogos(
  agents: readonly (string | null)[],
): (string | null)[] {
  return [...new Set(agents)].slice(0, DOOR_LOGOS);
}

/** The order of the agents list: who waits for the user first, then who works, then who is done. */
const ATTENTION: Record<AgentState, number> = {
  blocked: 0,
  waiting: 1,
  working: 2,
  done: 3,
};

/** Counts agents from the live map, including workers in run worktrees. */
export function waitingAgentCount(
  answer: LiveWork | { kind: "failed" } | null,
): number | null {
  if (answer?.kind !== "live" || answer.agents.kind !== "agents") return null;
  const states = new Map<string, AgentState | null>();
  if (answer.workers.kind === "workers")
    for (const { terminal, state } of answer.workers.workers)
      states.set(terminal, state);

  let withoutTerminal = 0;
  for (const { terminal, state } of answer.agents.agents) {
    if (terminal !== null) states.set(terminal, state);
    else if (needsAnswer(state)) withoutTerminal += 1;
  }
  return withoutTerminal + [...states.values()].filter(needsAnswer).length;
}

function needsAnswer(state: AgentState | null): boolean {
  return state === "blocked" || state === "waiting";
}

/**
 * The agents of the workspace that stand at no star and are no single session: who needs the user
 * first, then by title.
 */
export function unlinkedAgents(inputs: LiveInputs): WorkspaceAgent[] {
  const linked = new Set([
    ...atWork(inputs).map((worker) => worker.terminal),
    ...inputs.sessions.map((session) => session.terminal),
  ]);
  return inputs.agents
    .filter((agent) => agent.terminal === null || !linked.has(agent.terminal))
    .sort(
      (a, b) =>
        ATTENTION[a.state] - ATTENTION[b.state] ||
        (a.title ?? "").localeCompare(b.title ?? ""),
    );
}

/** The first agent whose turn cannot place it, with why, so its logo does not sit at a stale star unsaid; null while all can be placed. */
export function focusFailure(
  agents: readonly WorkspaceAgent[],
): { title: string | null; cause: string } | null {
  for (const { title, focusError } of agents)
    if (focusError !== null) return { title, cause: focusError };
  return null;
}

/** How far a zoomed-out field may lift the signs above a star at most, so they do not swallow their neighbours. */
const MAX_SIGN_LIFT = 2;

/** The share of their own size the signs above a star keep on screen while the field shrinks; less leaves them unreadable, more pushes a badge past the field's edge. */
const SIGN_KEEP = 0.8;

/**
 * The scale of the signs above a star (badge, count, review sign) at the camera's zoom `k`: they
 * keep `SIGN_KEEP` of their size on screen while the field shrinks, up to `MAX_SIGN_LIFT`, and
 * grow with it once it zooms in.
 */
export function signLift(k: number): number {
  return Math.min(MAX_SIGN_LIFT, Math.max(1, SIGN_KEEP / k));
}

/** A star's badge: the star's field x and the badge's half width in field px before `signLift`. */
export type SignSpan = { x: number; half: number };

/** How far inside the field's edges a badge of the rest view ends. */
const SIGN_EDGE = 8;

/**
 * `view`, shifted sideways just enough that every badge in `signs` lies within the field `width`
 * wide, as long as the whole field `[minX, maxX]` stays in sight; unchanged where it already does
 * or where the badges cannot fit both edges at once.
 */
export function clearSigns(
  view: View,
  signs: readonly SignSpan[],
  field: { width: number; minX: number; maxX: number },
): View {
  if (signs.length === 0) return view;
  const lift = signLift(view.k);
  const left = Math.min(
    ...signs.map((s) => (s.x - s.half * lift) * view.k + view.x),
  );
  const right = Math.max(
    ...signs.map((s) => (s.x + s.half * lift) * view.k + view.x),
  );
  if (right - left > field.width - 2 * SIGN_EDGE) return view;
  const overhang =
    left < SIGN_EDGE
      ? SIGN_EDGE - left
      : Math.min(0, field.width - SIGN_EDGE - right);
  // The field's own extent must stay in sight after the shift.
  const room = Math.max(
    0,
    overhang > 0
      ? field.width - (field.maxX * view.k + view.x)
      : field.minX * view.k + view.x,
  );
  const dx =
    overhang > 0 ? Math.min(overhang, room) : Math.max(overhang, -room);
  return dx === 0 ? view : { ...view, x: view.x + dx };
}

/**
 * The list "Agents" stands 16 px above the field's bottom edge; a star of the lowest row keeps
 * its label below it (about 24 px) and a gap of 8 px above the list. In CSS pixels.
 */
const LIST_CLEARANCE = 48;

/**
 * How much of the field's bottom its rest view leaves to the list "Agents", `list` px high, so no
 * star hides under it: what the list reaches beyond the padding `pad`, at most a third of the
 * field's height `field`.
 */
export function agentsRoom(list: number, field: number, pad: number): number {
  return Math.min(Math.max(0, list + LIST_CLEARANCE - pad), field / 3);
}

/** How many of a terminal's newest lines the peek shows, and how often it reads them again. */
export const PEEK_LINES = 80;
export const PEEK_EVERY_MS = 2000;
/** How close to the end a scrolled peek still counts as following it, in CSS pixels. */
const PEEK_SLACK = 8;

/** Whether the peek scrolled as `scroll` says stands at its end, so new lines keep it there. */
export function followsEnd(scroll: {
  top: number;
  height: number;
  client: number;
}): boolean {
  return scroll.height - scroll.top - scroll.client <= PEEK_SLACK;
}
