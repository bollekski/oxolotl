// The list "Agents" of the map (harvested from the predecessor's map): the agents the host runs in the
// workspace that stand at no star, each with logo, title and state, in a corner of the field that
// folds away. A click on an entry opens the peek into its terminal.
import type { WorkspaceAgent } from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { texts } from "../frame.ts";
import { redrawOnChange } from "../redraw.ts";
import { agentLogo } from "./agent-logo.ts";

type AgentsListHost = {
  /** The element the list stands in. */
  frame: HTMLElement;
  /** A click on an entry with a terminal; `opener` gets the focus back. */
  peek: (
    agent: WorkspaceAgent & { terminal: string },
    opener: HTMLElement,
  ) => void;
};

/** What the list shows: loading, why the agents or the workers of runs could not be read, or the agents. */
export type AgentsShown =
  | { kind: "loading" }
  | { kind: "error"; cause: string }
  | { kind: "agents"; agents: WorkspaceAgent[] };

export type AgentsList = {
  /** The list's box; the field keeps its stars clear of it. */
  node: HTMLElement;
  show: (shown: AgentsShown, workersFailure: string | null) => void;
};

export function createAgentsList(host: AgentsListHost): AgentsList {
  const a = texts.map.agents;
  const box = el("section", "k-agents");
  box.setAttribute("aria-label", a.title);
  const list = el("ul", "k-agents-list");
  let expanded = true;
  const toggle = button("k-btn k-agents-toggle", () => {
    expanded = !expanded;
    draw();
  });
  toggle.title = a.hint;
  let last: { shown: AgentsShown; workersFailure: string | null } = {
    shown: { kind: "loading" },
    workersFailure: null,
  };

  function draw(): void {
    const { shown, workersFailure } = last;
    toggle.replaceChildren(
      el("span", "k-twisty", expanded ? "▾" : "▸"),
      shown.kind === "agents" ? a.count(shown.agents.length) : a.title,
    );
    toggle.setAttribute("aria-expanded", String(expanded));
    const focused =
      document.activeElement instanceof HTMLElement &&
      list.contains(document.activeElement)
        ? document.activeElement.dataset.terminal
        : undefined;
    list.replaceChildren(
      ...(expanded ? entries(shown, workersFailure, host) : []),
    );
    if (focused !== undefined)
      list
        .querySelector<HTMLElement>(`[data-terminal="${CSS.escape(focused)}"]`)
        ?.focus();
    box.replaceChildren(toggle, ...(expanded ? [list] : []));
    if (box.parentNode !== host.frame) host.frame.append(box);
  }

  const redraw = redrawOnChange(draw);
  return {
    node: box,
    show(shown, workersFailure) {
      last = { shown, workersFailure };
      redraw(last);
    },
  };
}

/** The lines of the open list: the workers' failure, then loading, the agents' failure, the empty note or one entry per agent. */
function entries(
  shown: AgentsShown,
  workersFailure: string | null,
  host: AgentsListHost,
): HTMLElement[] {
  const a = texts.map.agents;
  const failed = (text: string) => {
    const line = el("li", "k-agents-note k-agents-fail", text);
    line.setAttribute("role", "alert");
    return line;
  };
  const head =
    workersFailure === null
      ? []
      : [failed(texts.map.badge.failed(workersFailure))];
  switch (shown.kind) {
    case "loading":
      return [...head, el("li", "k-agents-note", a.loading)];
    case "error":
      return [...head, failed(a.failed(shown.cause))];
    case "agents":
      return [
        ...head,
        ...(shown.agents.length === 0
          ? [el("li", "k-agents-note", a.empty)]
          : shown.agents.map((agent) => el("li", "", entry(agent, host)))),
      ];
  }
}

/** One agent: a button that opens the peek, or a plain line when the host names no terminal. */
function entry(agent: WorkspaceAgent, host: AgentsListHost): HTMLElement {
  const a = texts.map.agents;
  const parts = [
    agentLogo(agent.agent, 16),
    el("span", "k-agents-title", agent.title ?? a.untitled),
    el(
      "span",
      `k-agents-state k-${agent.state}`,
      texts.map.agentState[agent.state],
    ),
  ];
  const terminal = agent.terminal;
  if (terminal === null) {
    const line = el("div", "k-agents-entry", ...parts);
    line.title = a.noTerminal;
    return line;
  }
  const node = button(
    "k-agents-entry",
    () => host.peek({ ...agent, terminal }, node),
    ...parts,
  );
  node.dataset.terminal = terminal;
  node.title = texts.map.peek.openHint;
  return node;
}
