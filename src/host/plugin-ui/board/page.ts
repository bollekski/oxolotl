import {
  type ActionAnswer,
  type BoardRuns,
  type PipelinesSetups,
  type ProjectRequest,
  pipelineRequests,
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
import { type Controls, laneView } from "./cards.ts";
import {
  columns,
  type Filters,
  itemsOf,
  type Lane,
  type WorkContent,
} from "./model.ts";

const t = texts.board;
const lanes: Lane[] = ["open", "active", "done"];

function content<T extends BoardRuns | PipelinesSetups>(answer: T) {
  if (answer.kind === "error") throw new Error(answer.cause);
  if (answer.kind === "no-workspace") {
    const { cause, next } = workspaceMessage(answer.problem);
    throw new Error(`${cause} ${next}`);
  }
  return answer as Extract<T, { kind: "runs" | "pipelines" }>;
}

export function mountBoard(
  root: HTMLElement,
  project: ProjectRequest,
  first: WorkContent,
  reload: () => Promise<void>,
) {
  const view = el("div", "b-board");
  const notice = el("div", "");
  notice.setAttribute("role", "status");
  const panel = el("div", "");
  view.append(notice, panel);
  root.replaceChildren(view);
  const narrow = matchMedia("(width < 640px)");
  const expanded = new Set<Lane>(["active"]);
  const picked = new Set<string>();
  const filters: Filters = { scope: "", todo: false, debt: false };
  let menu: string | null = null;
  let older = false;
  let work = first;
  let live: MapLive | null = null;
  let runs: Extract<BoardRuns, { kind: "runs" }> | null = null;
  let setups: Extract<PipelinesSetups, { kind: "pipelines" }> | null = null;
  let failure: string | null = null;
  let closed = false;
  let sending = Promise.resolve();
  let nextFocus: string | null = null;
  function focus(key: string) {
    for (const node of panel.querySelectorAll<HTMLElement>("[data-key]")) {
      if (node.dataset.key === key) {
        node.focus({ preventScroll: true });
        return;
      }
    }
  }
  function update() {
    if (closed || root.hidden) return;
    redraw([
      work,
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
    } else if (!runs || !setups) {
      const busy = el("div", "t-center", t.loading);
      busy.setAttribute("aria-busy", "true");
      panel.replaceChildren(busy);
    } else {
      render(runs, setups);
    }
    if (key) focus(key);
  }
  const redraw = redrawOnChange(draw);
  function toolbar() {
    const scope = keyed(el("select", ""), "scope");
    scope.setAttribute("aria-label", t.scope);
    scope.add(new Option(t.all, ""));
    for (const item of work.items) {
      if (item.type === "epic" || item.type === "feature")
        scope.add(
          new Option(
            item.type === "epic" ? `${t.epic} · ${item.title}` : item.title,
            item.id,
          ),
        );
    }
    if (
      !Array.from(scope.options).some(
        (option) => option.value === filters.scope,
      )
    )
      filters.scope = "";
    scope.value = filters.scope;
    scope.onchange = () => {
      filters.scope = scope.value;
      filterChanged();
    };
    const bar = el("div", "b-row", scope);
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
  function filterChanged() {
    picked.clear();
    menu = null;
    older = false;
    update();
  }
  function render(
    data: Extract<BoardRuns, { kind: "runs" }>,
    choices: Extract<PipelinesSetups, { kind: "pipelines" }>,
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
    const open = new Set(cards.open.map((card) => card.item.id));
    for (const id of picked) if (!open.has(id)) picked.delete(id);
    if (menu && !open.has(menu)) menu = null;
    const controls: Controls = {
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
    notice.textContent = t.pending;
    try {
      const answer = (await transport.request(method, {
        ...project,
        ...input,
      })) as ActionAnswer;
      const cause = causeOf(answer);
      if (cause) throw new Error(cause);
      notice.textContent = "";
    } catch (error) {
      notice.textContent = `${messageOf(error)} ${t.next}`;
    }
    if (method === requirementRequests.pipeline && !closed) await reload();
  }
  let needSetups = true;
  const refresh = paced(
    async () => {
      if (closed || root.hidden) return;
      try {
        if (!work.board) throw new Error(t.reload);
        const readSetups = needSetups || !setups;
        needSetups = false;
        const [list, plans] = await Promise.all([
          transport.request(
            runsRequests.boardRuns,
            project,
          ) as Promise<BoardRuns>,
          readSetups
            ? (transport.request(
                pipelineRequests.pipelinesSetups,
                project,
              ) as Promise<PipelinesSetups>)
            : null,
        ]);
        runs = content(list);
        if (plans) setups = content(plans);
        failure = null;
      } catch (error) {
        failure = messageOf(error);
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
  view.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu) {
      nextFocus = `pipe-${menu}`;
      menu = null;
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
      clearInterval(poll);
      narrow.removeEventListener("change", update);
      root.replaceChildren();
    },
  };
}
