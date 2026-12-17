import {
  type ActionAnswer,
  type BoardRuns,
  type PipelinesList,
  type ProjectRequest,
  type ProjectSettingsAnswer,
  pipelineRequests,
  projectSettingsRequests,
  requirementRequests,
  runsRequests,
} from "../../ui-facade.contract/index.ts";
import { button, el, keyed } from "../element.ts";
import { messageOf, texts, transport } from "../frame.ts";
import type { MapLive } from "../map/live.ts";
import { liveInputs } from "../map/live-model.ts";
import { paced } from "../paced.ts";
import { redrawOnChange } from "../redraw.ts";
import { causeOf } from "../requirements/page.ts";
import { operatorActions } from "../settings/operator.ts";
import { seen } from "../sight.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { boardActions } from "./actions.ts";
import { type Controls, laneView } from "./cards.ts";
import { gestures, type Talk } from "./drag.ts";
import {
  columns,
  donePeriods,
  type Filters,
  itemsOf,
  type Lane,
  marked,
  type WorkContent,
} from "./model.ts";
import type { Pending } from "./moves.ts";

const t = texts.board;
const lanes: Lane[] = ["open", "active", "done"];
const NOTICE_MS = 5000;

function content<T extends BoardRuns | PipelinesList | ProjectSettingsAnswer>(
  answer: T,
) {
  if (answer.kind === "error") throw new Error(answer.cause);
  if (answer.kind === "no-workspace") {
    const { cause, next } = workspaceMessage(answer.problem);
    throw new Error(`${cause} ${next}`);
  }
  return answer as Extract<T, { kind: "runs" | "pipelines" | "settings" }>;
}

export function mountBoard(
  root: HTMLElement,
  project: ProjectRequest,
  first: WorkContent,
  reload: () => Promise<void>,
  talk: Talk,
) {
  const view = el("div", "b-board");
  const notice = el("div", "b-notice");
  notice.setAttribute("role", "status");
  const panel = el("div", "");
  view.append(notice, panel);
  root.replaceChildren(view);
  const narrow = matchMedia("(width < 640px)");
  const expanded = new Set<Lane>(["active"]);
  const picked = new Set<string>();
  const filters: Filters = {
    scope: "",
    todo: false,
    debt: false,
    done: "week",
  };
  let menu: string | null = null;
  let older = false;
  let work = first;
  let live: MapLive | null = null;
  let runs: Extract<BoardRuns, { kind: "runs" }> | null = null;
  let setups: Extract<PipelinesList, { kind: "pipelines" }> | null = null;
  let failure: string | null = null;
  let closed = false;
  let sending = Promise.resolve();
  let nextFocus: string | null = null;
  let worktree: boolean | null = null;
  let drag: ReturnType<typeof gestures> | undefined;
  let noticeTimer: ReturnType<typeof setTimeout> | undefined;
  /** Stays until the next message or a press on the board. */
  function hold(message: string) {
    clearTimeout(noticeTimer);
    notice.textContent = message;
  }
  function announce(message: string) {
    hold(message);
    noticeTimer = setTimeout(() => hold(""), NOTICE_MS);
  }
  const actions = boardActions(project, {
    changed: update,
    counted: showCountdown,
    announce,
    reload,
    refresh: () => refresh.now(),
    reveal(lane, key) {
      expanded.add(lane);
      nextFocus = key;
      update();
    },
  });
  const nodeOf = (key: string) =>
    Array.from(panel.querySelectorAll<HTMLElement>("[data-key]")).find(
      (node) => node.dataset.key === key,
    );
  /** In place: a redraw each second would swallow a click on Undo that it interrupts. */
  function showCountdown({ items, left }: Pending) {
    nodeOf(`countdown-${items[0]}`)?.replaceChildren(t.countdown(left));
  }
  function update() {
    if (closed || root.hidden || drag?.dragging()) return;
    redraw([
      work,
      worktree,
      actions.pending.map(({ left, ...start }) => [start, left > 0]),
      [...actions.errors],
      [...actions.merging],
      runs,
      setups,
      live?.current(),
      live?.sessions(),
      failure,
      filters,
      menu,
      older,
      [...picked],
      [...expanded],
      narrow.matches,
      Math.floor(Date.now() / 60000),
    ]);
  }
  function draw() {
    const active = document.activeElement;
    const key =
      nextFocus ??
      (active instanceof HTMLElement && panel.contains(active)
        ? active.dataset.key
        : null);
    nextFocus = null;
    if (failure !== null) {
      const error = el(
        "div",
        "t-message",
        el("h2", "", t.error),
        el("p", "", failure),
        el("p", "", t.next),
        button(
          "",
          () => {
            failure = null;
            update();
            refresh.now();
          },
          t.retry,
        ),
      );
      error.setAttribute("role", "alert");
      panel.replaceChildren(error);
    } else if (!runs || !setups || worktree === null) {
      const busy = el("div", "t-center", t.loading);
      busy.setAttribute("aria-busy", "true");
      panel.replaceChildren(busy);
    } else {
      render(runs, setups, worktree);
    }
    if (key) nodeOf(key)?.focus({ preventScroll: true });
  }
  const redraw = redrawOnChange(draw);
  function toolbar() {
    const scope = keyed(el("select", ""), "scope");
    scope.setAttribute("aria-label", t.scope);
    scope.add(new Option(t.all, ""));
    const scopes = work.items.filter(
      ({ type }) => type === "epic" || type === "feature",
    );
    const epics = new Map<string, HTMLElement>();
    for (const { id, type, title } of scopes) {
      if (type !== "epic") continue;
      const group = el("optgroup", "");
      group.setAttribute("label", title);
      group.append(new Option(`${t.epic} · ${title}`, id));
      epics.set(id, group);
    }
    for (const { id, type, title, parent } of scopes) {
      const group = epics.get(type === "epic" ? id : (parent ?? id));
      if (type === "feature") (group ?? scope).append(new Option(title, id));
      else if (group) scope.append(group);
    }
    if (!scopes.some(({ id }) => id === filters.scope)) filters.scope = "";
    scope.value = filters.scope;
    scope.onchange = () => {
      filters.scope = scope.value;
      filterChanged();
    };
    const bar = el("div", "b-row", scope, periodFilter());
    for (const key of ["todo", "debt"] as const) {
      const toggle = keyed(
        button(
          "",
          () => {
            filters[key] = !filters[key];
            filterChanged();
          },
          key === "todo"
            ? texts.requirements.tabs.todos
            : texts.requirements.tabs.debts,
        ),
        key,
      );
      toggle.setAttribute("aria-pressed", String(filters[key]));
      bar.append(toggle);
    }
    return bar;
  }
  function periodFilter() {
    const select = keyed(el("select", ""), "period");
    select.setAttribute("aria-label", t.period);
    for (const period of donePeriods)
      select.add(new Option(t.periods[period], period));
    select.value = filters.done;
    select.onchange = () => {
      const next = donePeriods.find((period) => period === select.value);
      if (!next)
        throw new Error(
          `board/page.ts: unknown period "${select.value}". Report this bug.`,
        );
      filters.done = next;
      filterChanged();
    };
    return select;
  }
  function filterChanged() {
    picked.clear();
    menu = null;
    older = false;
    update();
  }
  function render(
    data: Extract<BoardRuns, { kind: "runs" }>,
    choices: Extract<PipelinesList, { kind: "pipelines" }>,
    worktree: boolean,
  ) {
    const bar = toolbar();
    const items = itemsOf(work);
    const inputs = liveInputs(
      live?.current() ?? null,
      live?.sessions() ?? null,
      items.map((item) => item.id),
    );
    const cards = columns(
      {
        items,
        tree: work.items,
        runs: data.runs,
        live: inputs,
        pipelines: choices.pipelines,
        defaultAgent: choices.defaultAgent,
        filters,
        now: Date.now(),
      },
      t,
    );
    for (const lane of ["open", "active"] as const) {
      for (const card of cards[lane]) {
        const error =
          lane === "active" && card.run
            ? actions.errors.get(card.run.runId)
            : actions.errors.get(card.item.id);
        if (error) card.reason = error;
        if (card.run && actions.merging.has(card.run.runId))
          card.reason = t.pending;
      }
    }
    for (const start of actions.pending) {
      for (const id of start.items) {
        const index = cards.open.findIndex((card) => card.item.id === id);
        if (index < 0) continue;
        const [card] = cards.open.splice(index, 1);
        if (!card) throw new Error(t.reload);
        cards.active.unshift({
          ...card,
          lane: "active",
          run: undefined,
          reason: null,
          pipeline: start.pipeline ?? undefined,
        });
      }
    }
    cards.open.sort(marked);
    cards.active.sort(marked);
    const open = new Set(cards.open.map((card) => card.item.id));
    drag = gestures(
      {
        runs: data.runs,
        pipelines: choices.pipelines,
        worktree,
        pending: actions.pending,
        merging: actions.merging,
        open,
        titleOf: (id) => items.find((item) => item.id === id)?.title ?? id,
      },
      cards,
      picked,
      actions,
      talk,
      announce,
      update,
    );
    for (const id of picked) if (!open.has(id)) picked.delete(id);
    if (menu && !open.has(menu)) menu = null;
    const controls: Controls = {
      drag,
      actions,
      picked,
      menu,
      pipelines: choices.pipelines,
      defaultAgent: choices.defaultAgent,
      select(id) {
        if (picked.has(id)) picked.delete(id);
        else picked.add(id);
        update();
      },
      open(id) {
        act(requirementRequests.open, { id });
      },
      choose(id) {
        menu = id;
        update();
      },
      save(id, pipeline) {
        const ids = picked.has(id) ? [...picked] : [id];
        nextFocus = `pipe-${id}`;
        menu = null;
        update();
        act(requirementRequests.pipeline, { ids, pipeline });
      },
    };
    const sections = lanes.map((lane) =>
      laneView(lane, cards[lane], controls, {
        folded: narrow.matches ? !expanded.has(lane) : null,
        toggle() {
          if (expanded.has(lane)) expanded.delete(lane);
          else expanded.add(lane);
          update();
        },
        older,
        more() {
          older = true;
          nextFocus = `card-${cards.done[20]?.item.id}`;
          update();
        },
      }),
    );
    panel.replaceChildren(bar);
    if (
      !items.some((item) => item.type === "story" || item.type === "bug") &&
      !filters.todo &&
      !filters.debt
    ) {
      const empty = el(
        "div",
        "t-message",
        el("h2", "", t.empty),
        el("p", "", t.plan),
      );
      const operator = operatorActions(empty, project);
      empty.append(operator.action("operator", t.operator), operator.feedback);
      panel.append(empty);
    } else
      panel.append(
        el("div", "b-lanes", ...sections),
        el("p", "b-small", t.keys),
      );
  }
  /** One after another, so that a choice made while another is sent is kept. */
  function act(method: string, input: object) {
    sending = sending.then(() => send(method, input));
  }
  async function send(method: string, input: object) {
    hold(t.pending);
    try {
      const answer = (await transport.request(method, {
        ...project,
        ...input,
      })) as ActionAnswer;
      const cause = causeOf(answer);
      if (cause) throw new Error(cause);
      hold("");
    } catch (error) {
      hold(`${messageOf(error)} ${t.next}`);
    }
    if (method === requirementRequests.pipeline && !closed) await reload();
  }
  let needSetups = true;
  const refresh = paced(
    async () => {
      const loaded = runs !== null && setups !== null;
      if (closed || (root.hidden && loaded)) return;
      const readSetups = needSetups || !setups;
      needSetups = false;
      try {
        if (!work.board) throw new Error(t.reload);
        const [list, plans, settings] = await Promise.all([
          transport.request(
            runsRequests.boardRuns,
            project,
          ) as Promise<BoardRuns>,
          readSetups
            ? (transport.request(
                pipelineRequests.pipelinesList,
                project,
              ) as Promise<PipelinesList>)
            : null,
          readSetups || worktree === null
            ? (transport.request(
                projectSettingsRequests.read,
                project,
              ) as Promise<ProjectSettingsAnswer>)
            : null,
        ]);
        runs = content(list);
        actions.received(new Set(runs.runs.map((run) => run.runId)));
        if (settings) worktree = content(settings).settings.worktree;
        if (plans) setups = content(plans);
        failure = null;
      } catch (error) {
        failure = messageOf(error);
        needSetups ||= readSetups;
      }
      update();
    },
    1500,
    seen,
  );
  const poll = setInterval(() => {
    if (!root.hidden) refresh.ask();
  }, 5000);
  narrow.addEventListener("change", update);
  addEventListener("pagehide", actions.startCounting);
  view.addEventListener("pointerdown", () => hold(""));
  view.addEventListener("click", ({ target }) => {
    if (!menu || (target instanceof Element && target.closest(".b-picker")))
      return;
    menu = null;
    update();
  });
  view.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu) {
      nextFocus = `pipe-${menu}`;
      menu = null;
      update();
    } else if (event.key === "Escape" && picked.size) {
      picked.clear();
      update();
    }
  });
  return {
    enter() {
      needSetups = true;
      update();
      refresh.now();
    },
    update(next: WorkContent) {
      work = next;
      update();
      if (!root.hidden) refresh.ask();
    },
    live(next: MapLive) {
      live = next;
      update();
      if (!root.hidden) refresh.ask();
    },
    close() {
      closed = true;
      removeEventListener("pagehide", actions.startCounting);
      actions.startCounting();
      clearInterval(poll);
      clearTimeout(noticeTimer);
      narrow.removeEventListener("change", update);
      root.replaceChildren();
    },
  };
}
