import {
  type AgentFocus,
  AgentFocusError,
  type AgentFocusSources,
  type AgentState,
  type NamedItem,
} from "../agent-focus.contract/index.ts";
import { mentionedItem } from "./mention.ts";

/** The items a turn may name, or why they cannot be read. */
type Items =
  | { kind: "items"; items: readonly NamedItem[] }
  | { kind: "unreadable"; problem: string };

/** A turn: the items of its workspace and its tool calls, counted one after another. */
type Turn = { items: Promise<Items>; calls: Promise<void> };

/** What is known of a terminal's agent; `open` while its turn still waits for its first mention. */
type Tracked = {
  state: AgentState;
  item: string | null;
  turn: Turn | null;
  open: boolean;
  problem: string | null;
};

/** The most terminals remembered; the one heard of longest ago goes first. */
const MAX_TRACKED = 200;

/**
 * Whether the agent begins a new turn when its state goes from `before` (undefined when unknown) to
 * `now`: it starts working after waiting or being done. Back from `blocked`, a question inside the
 * turn, it goes on with the same one.
 */
function startsTurn(before: AgentState | undefined, now: AgentState): boolean {
  return now === "working" && before !== "working" && before !== "blocked";
}

export function createAgentFocus({
  itemsOf,
  changed,
}: AgentFocusSources): AgentFocus {
  const tracked = new Map<string, Tracked>();

  /** Puts `entry` last and forgets the terminals beyond `MAX_TRACKED`, oldest first. */
  function remember(terminal: string, entry: Tracked): void {
    tracked.delete(terminal);
    tracked.set(terminal, entry);
    for (const oldest of tracked.keys()) {
      if (tracked.size <= MAX_TRACKED) return;
      tracked.delete(oldest);
    }
  }

  async function itemsFor(workspace: string | null): Promise<Items> {
    try {
      return { kind: "items", items: await itemsOf(workspace) };
    } catch (error) {
      if (!(error instanceof AgentFocusError)) throw error;
      return { kind: "unreadable", problem: error.message };
    }
  }

  /** Notes why `turn` cannot place the agent, or that it can again, once its items are read. */
  async function settle(terminal: string, turn: Turn): Promise<void> {
    const read = await turn.items;
    const now = tracked.get(terminal);
    const problem = read.kind === "unreadable" ? read.problem : null;
    if (now?.turn !== turn || now.problem === problem) return;
    now.problem = problem;
    changed(terminal);
  }

  /** Counts one tool call of `turn`, unless a newer turn of the terminal began meanwhile. */
  async function count(
    terminal: string,
    turn: Turn,
    input: unknown,
  ): Promise<void> {
    const read = await turn.items;
    const now = tracked.get(terminal);
    if (read.kind !== "items" || now?.turn !== turn || !now.open) return;
    const item = mentionedItem(input, read.items);
    if (item === null) return;
    now.open = false;
    if (item === now.item) return;
    now.item = item;
    changed(terminal);
  }

  return {
    status({ terminal, workspace, state }) {
      const known = tracked.get(terminal);
      const entry: Tracked = {
        item: null,
        turn: null,
        open: false,
        problem: null,
        ...known,
        state,
      };
      if (!startsTurn(known?.state, state)) {
        remember(terminal, entry);
        return Promise.resolve();
      }
      const turn: Turn = {
        items: itemsFor(workspace),
        calls: Promise.resolve(),
      };
      remember(terminal, { ...entry, turn, open: true });
      return settle(terminal, turn);
    },
    tool(terminal, input) {
      const known = tracked.get(terminal);
      if (!known?.turn || !known.open) return Promise.resolve();
      const { turn } = known;
      turn.calls = turn.calls.then(() => count(terminal, turn, input));
      return turn.calls;
    },
    place(terminal) {
      const known = tracked.get(terminal);
      return { item: known?.item ?? null, problem: known?.problem ?? null };
    },
  };
}
