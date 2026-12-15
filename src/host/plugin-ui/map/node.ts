// The node panel of the map (map.ts): the selected star's kind, id, title, state, delivery and
// what it waits for or frees, with "Open" for its file and, for an open or built story, bug or
// todo, "Start", which opens the dialog "Start". For a star an agent works
// at, its badge with "Peek" and, where the host brings terminals to the front, "Show terminal". It shows why "Open" or "Show terminal" failed
// until another star shows.
import type { ItemStatus } from "../../../logic/work.contract/index.ts";
import {
  type ItemOpen,
  type ProjectRequest,
  requests,
} from "../../ui-facade.contract/index.ts";
import { showWithNavigation } from "../capabilities.ts";
import { button, el } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { type StartTarget, talkReasonOf } from "../start/model.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { agentLogo } from "./agent-logo.ts";
import { focusTerminal } from "./live.ts";
import type { Badge } from "./live-model.ts";
import { type Field, fieldLists, GOAL, type Star } from "./model.ts";
import type { PeekTarget } from "./peek.ts";
import { badgeClass, badgeText, icon } from "./svg.ts";

type NodeHost = {
  /** The project the editor shows, for the worker's requests. */
  project: ProjectRequest;
  /** The element the panel opens in. */
  frame: HTMLElement;
  /** "Close": deselects the star. */
  close: () => void;
  /** Opens the peek into a terminal; `opener` gets the focus back. */
  peek: (target: PeekTarget, opener: HTMLElement) => void;
  /** Opens the dialog "Start"; `opener` gets the focus back. */
  start: (target: StartTarget, opener: HTMLElement) => void;
};

/** What the panel shows: `star` of `field` and its work item. */
type NodeView = {
  field: Field;
  star: Star;
  item: ItemStatus;
  /** The badge of the agent at work at the star, null while none is. */
  badge: Badge | null;
};

export type NodePanel = {
  show: (view: NodeView) => void;
  hide: () => void;
  /** How far the open panel reaches in from the frame's right edge and down from its top, 0 while it is closed. */
  covers: () => { width: number; height: number };
};

export function createNodePanel(host: NodeHost): NodePanel {
  const panel = el("section", "k-node");
  /** What the panel shows now, null while it is closed. */
  let shown: NodeView | null = null;
  /** Why the last "Open" failed; null while it worked. */
  let failure: { title: string; message: string } | null = null;
  /** Counts the panel's requests, so that only the answer to the latest one shows. */
  let acting = 0;

  function rerender(): void {
    if (shown !== null) render(shown);
  }

  /** Brings the terminal of the agent at work to the front; shows why not, if it did not. */
  async function showTerminal(star: Star, terminal: string): Promise<void> {
    const mine = ++acting;
    const cause = await focusTerminal(terminal);
    if (mine !== acting) return;
    failure =
      cause === null
        ? null
        : { title: texts.map.node.terminalFailed, message: cause };
    if (shown?.star.id === star.id) rerender();
  }

  /** The badge of the agent at work at the star, with "Peek" and "Show terminal". */
  function atWork({ star, badge }: NodeView): HTMLElement[] {
    if (badge === null) return [];
    const line = el(
      "div",
      "k-node-state",
      el(
        "span",
        `k-badge ${badgeClass(badge)}`,
        agentLogo(badge.agent, 14),
        badgeText(badge),
      ),
    );
    const peek = button(
      "k-act",
      () =>
        host.peek(
          { terminal: badge.terminal, name: star.title, agent: badge.agent },
          peek,
        ),
      texts.map.peek.open,
    );
    peek.title = texts.map.peek.openHint;
    const show = button(
      "k-act",
      () => void showTerminal(star, badge.terminal),
      texts.map.node.terminal,
    );
    show.title = texts.map.node.terminalHint;
    showWithNavigation(show);
    return [line, el("div", "k-node-actions", peek, show)];
  }

  async function openFile(item: ItemStatus): Promise<void> {
    const mine = ++acting;
    let cause: string | null;
    try {
      const answer = (await transport.request(requests.itemOpen, {
        ...host.project,
        id: item.id,
      })) as ItemOpen;
      cause = causeOf(answer);
    } catch {
      cause = texts.map.requestFailed;
    }
    if (mine !== acting) return;
    failure =
      cause === null
        ? null
        : { title: texts.map.node.openFailed(item.id), message: cause };
    rerender();
  }

  /** A blocked star names what it waits for; any other what it frees. */
  function relation(f: Field, star: Star): string | null {
    const titleOf = (id: string) => {
      if (id === GOAL) return f.title;
      const to = f.stars.find((s) => s.id === id);
      if (to === undefined)
        throw new Error(
          `map: lane from ${star.id} leads to ${id}, which is no star of the field; a bug in buildField() of src/host/plugin-ui/map/model.ts, report it`,
        );
      return to.title;
    };
    const waiting =
      star.state === "blocked"
        ? fieldLists(f).waiting.find((w) => w.id === star.id)
        : undefined;
    const frees = f.edges
      .filter((e) => e.from === star.id)
      .map((e) => titleOf(e.to));
    if (waiting !== undefined) return texts.map.node.waitsFor(waiting.waitsFor);
    return frees.length === 0 ? null : texts.map.node.frees(frees);
  }

  /** "Start" of an open or built item or a container awaiting a talk, which opens the dialog "Start". */
  function starters({ item, star }: NodeView): HTMLButtonElement[] {
    const built = item.delivery === "built";
    const talk = talkReasonOf(item);
    if (!isOpen(item) && !built && (talk === null || star.state === "closed"))
      return [];
    const { id, title } = item;
    const t = texts.start;
    const node = button(
      "k-act k-primary",
      () => host.start({ id, title, built, talk }, node),
      icon("play"),
      t.open,
    );
    node.title = t.openHint;
    node.dataset.start = id;
    return [node];
  }

  function actions(view: NodeView): HTMLElement[] {
    const { item } = view;
    const open = button(
      "k-act",
      () => void openFile(item),
      texts.map.node.open,
    );
    open.title = texts.map.node.openHint;
    return [
      el(
        "div",
        "k-node-actions",
        ...starters(view),
        open,
        button("k-act k-ghost", host.close, texts.map.node.close),
      ),
    ];
  }

  function render(view: NodeView): void {
    const { field: f, star, item } = view;
    const rel = relation(f, star);
    const state = el(
      "div",
      "k-node-state",
      el("span", `k-badge st-${star.state}`, texts.map.node.states[star.state]),
    );
    if (star.delivery !== null)
      state.append(
        el(
          "span",
          `k-badge dl-${star.delivery}`,
          texts.map.deliveries[star.delivery],
        ),
      );
    if (star.progress !== null)
      state.append(
        texts.map.node.progress(star.progress.done, star.progress.total),
      );
    if (star.review)
      state.append(el("span", "k-badge k-review", texts.map.reviewSign));
    panel.replaceChildren(
      el("span", "k-eyebrow", texts.kinds[item.type]),
      el("span", "k-node-title", star.title),
      el("span", "k-mono", star.id),
      state,
      ...(rel === null ? [] : [el("span", "k-node-rel", rel)]),
      ...atWork(view),
      ...actions(view),
      ...(failure === null
        ? []
        : [
            el(
              "div",
              "k-node-fail",
              el("strong", "", failure.title),
              failure.message,
            ),
          ]),
    );
    panel.setAttribute("aria-label", texts.map.node.label(star.title));
    if (panel.parentNode !== host.frame) host.frame.append(panel);
  }

  return {
    show(view) {
      // Another star drops the failure of the one before.
      if (shown?.star.id !== view.star.id) failure = null;
      shown = view;
      render(view);
    },
    hide() {
      shown = null;
      failure = null;
      panel.remove();
    },
    covers() {
      if (!panel.isConnected) return { width: 0, height: 0 };
      const outer = host.frame.getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      return { width: outer.right - box.left, height: box.bottom - outer.top };
    },
  };
}

/** A story, bug or todo that is not done; a done or dropped one offers no "Start". */
function isOpen(item: ItemStatus): boolean {
  return (
    (item.type === "story" || item.type === "bug" || item.type === "todo") &&
    item.delivered !== true &&
    item.disposition !== "wontfix"
  );
}

/** Why the host did not open the file, or null when it did. */
function causeOf(answer: ItemOpen): string | null {
  switch (answer.kind) {
    case "opened":
      return null;
    case "error":
      return answer.cause;
    case "no-workspace": {
      const { cause, next } = workspaceMessage(answer.problem);
      return `${cause} ${next}`;
    }
  }
}
