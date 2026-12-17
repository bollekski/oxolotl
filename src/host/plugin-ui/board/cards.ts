import type {
  BoardRun,
  EditablePipeline,
} from "../../ui-facade.contract/index.ts";
import { button, el, keyed, outline } from "../element.ts";
import { texts } from "../frame.ts";
import { typeIcon } from "../requirements/icons.ts";
import type { Actions } from "./actions.ts";
import type { gestures } from "./drag.ts";
import type { Card, Lane } from "./model.ts";
import type { Pending } from "./moves.ts";

const t = texts.board;
const branchOutline =
  "M6 3v12m12-6q0 9-9 9M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z";
export type Controls = {
  actions: Actions;
  drag: ReturnType<typeof gestures>;
  picked: Set<string>;
  menu: string | null;
  pipelines: EditablePipeline[];
  defaultAgent: string;
  select(id: string): void;
  open(id: string): void;
  choose(id: string | null): void;
  save(id: string, pipeline: string | null): void;
};

function pipelinePicker(card: Card, controls: Controls) {
  const { id } = card.item;
  const name = card.pipeline ?? "default";
  const expanded = controls.menu === id;
  const toggle = keyed(
    button(
      `b-pipe${card.pipeline === undefined ? " b-unset" : ""}`,
      () => controls.choose(expanded ? null : id),
      name,
    ),
    `pipe-${id}`,
  );
  toggle.setAttribute("aria-expanded", String(expanded));
  toggle.setAttribute(
    "aria-label",
    `${t.pipeline} · ${name} · ${card.item.title}`,
  );
  const picker = el("div", "b-picker", toggle);
  if (expanded) {
    const menu = el("div", "b-options b-menu");
    for (const pipeline of controls.pipelines) {
      if (pipeline.kind !== "usable") continue;
      const choice = button(
        "",
        () => controls.save(id, pipeline.name),
        el("b", "", pipeline.name),
      );
      if (name === pipeline.name) choice.append(el("span", "b-check", "✓"));
      for (const step of pipeline.steps) {
        if (step.kind !== "fix")
          choice.append(
            el(
              "div",
              "b-small",
              step.id +
                " · " +
                texts.agentName(step.agent ?? controls.defaultAgent),
            ),
          );
      }
      choice.setAttribute("aria-pressed", String(name === pipeline.name));
      menu.append(keyed(choice, `${id}-${pipeline.name}`));
    }
    menu.append(
      keyed(
        button("", () => controls.save(id, null), t.unset),
        `unset-${id}`,
      ),
    );
    picker.append(menu);
  }
  return picker;
}

function detailsButton(card: Card, controls: Controls) {
  const { id, title } = card.item;
  const node = keyed(
    el("button", "b-title", el("span", "", title)),
    `card-${id}`,
  );
  node.type = "button";
  node.title = title;
  if (card.lane === "open") {
    node.setAttribute("aria-pressed", String(controls.picked.has(id)));
  }
  node.addEventListener("click", (event) => {
    if (
      card.lane === "open" &&
      (event.ctrlKey || event.metaKey || event.shiftKey)
    )
      controls.select(id);
    else controls.open(id);
  });
  return node;
}

function reasonLine(card: Card, reason: string) {
  const sign = el("span", "b-sign", card.mergeMissing ? "" : "!");
  if (card.mergeMissing) sign.append(outline(24, branchOutline));
  return el("div", "b-reason", sign, el("span", "", reason));
}

function status(card: Card) {
  const foot = el("div", "b-small");
  if (card.lane === "open") {
    if (card.blocked.length)
      foot.append(el("div", "", t.blocked(card.blocked.join(", "))));
    else if (!card.reason)
      foot.append(
        card.item.disposition === "ready-for-human" ? t.talk : t.ready,
      );
  }
  if (card.lane === "active") {
    const line = el("div", "b-row");
    for (const step of card.steps) {
      const sign = step.current
        ? "▶"
        : step.state === "completed"
          ? "✓"
          : step.state === "failed"
            ? "×"
            : "○";
      line.append(
        el("span", step.current ? "b-current" : "", `${sign} ${step.name}`),
      );
    }
    foot.append(line);
    if (card.agent && card.steps.some((step) => step.current)) {
      foot.append(
        el(
          "div",
          "b-current",
          texts.agentName(card.agent) +
            " · " +
            (card.minutes === null ? t.unavailable : t.minutes(card.minutes)),
        ),
      );
    } else if (card.item.awaitsReview && !card.reason) foot.append(t.review);
    else if (!card.reason && !card.steps.some((step) => step.current))
      foot.append(
        card.steps.every((step) => step.state === "completed")
          ? t.checked
          : t.notStarted,
      );
  }
  if (card.reason) foot.append(reasonLine(card, card.reason));
  return foot;
}

function ticket(card: Card, controls: Controls) {
  const { id, type } = card.item;
  const node = el("article", "b-card");
  if (controls.picked.has(id)) node.classList.add("b-picked");
  if (card.reason && card.waiting) node.classList.add("b-wait");
  if (card.lane === "done") node.classList.add("b-done");
  if (card.lane === "open" && card.blocked.length) node.classList.add("b-dim");
  const kind =
    type === "todo"
      ? texts.requirements.tabs.todos
      : type === "debt"
        ? texts.requirements.tabs.debts
        : null;
  const header = el(
    "header",
    "b-row b-meta",
    el("span", "", [card.feature, kind].filter(Boolean).join(" · ")),
  );
  if (type === "bug") header.append(typeIcon(type, t.bug));
  node.append(header);
  if (card.lane === "open") header.append(pipelinePicker(card, controls));
  else if (card.lane === "active")
    header.append(el("span", "b-run-pipe", card.pipeline ?? "default"));
  const title = detailsButton(card, controls);
  node.append(title);
  controls.drag.ticket(card, node, title);
  const pending = controls.actions.pending.find((start) =>
    start.items.includes(id),
  );
  if (pending) {
    if (pending.items.length === 1)
      node.append(startControls(pending, controls));
    return node;
  }
  if (card.lane !== "done") node.append(status(card));
  return node;
}

function startControls(start: Pending, controls: Controls) {
  const id = start.items[0];
  const undo = keyed(
    button(
      "",
      () => controls.actions.undo(start),
      start.pipeline === null ? t.cancel : t.undo,
    ),
    `undo-${id}`,
  );
  if (start.pipeline === null) {
    const choices = el("div", "b-options", el("b", "", t.chooseGroup));
    let first = true;
    for (const pipeline of controls.pipelines) {
      if (pipeline.kind !== "usable") continue;
      const option = button(
        "",
        () => controls.actions.choose(start, pipeline.name),
        el("b", "", pipeline.name),
        el("div", "b-small", pipeline.steps.map((step) => step.id).join(" · ")),
      );
      choices.append(
        keyed(option, first ? `choose-${id}` : `choose-${id}-${pipeline.name}`),
      );
      first = false;
    }
    choices.append(undo);
    return choices;
  }
  const row = el("div", "b-row b-count");
  if (start.items.length > 1) row.append(el("b", "", start.pipeline));
  if (start.left > 0)
    row.append(
      keyed(el("span", "", t.countdown(start.left)), `countdown-${id}`),
      undo,
    );
  else row.append(t.pending);
  return row;
}

/** A run of several items stands as one frame where its first card stands, in the order it works. */
function grouped(cards: Card[], controls: Controls) {
  const framed = new Set<string>();
  const pending = new Set<Pending>();
  return cards.flatMap((card) => {
    const start = controls.actions.pending.find((start) =>
      start.items.includes(card.item.id),
    );
    if (start && start.items.length > 1) {
      if (pending.has(start)) return [];
      pending.add(start);
      const members = start.items.flatMap((id) =>
        cards.filter((member) => member.item.id === id),
      );
      return [
        el(
          "div",
          "b-group",
          startControls(start, controls),
          ...members.map((member) => ticket(member, controls)),
        ),
      ];
    }
    const { run } = card;
    if (!run || run.items.length === 1) return [ticket(card, controls)];
    if (framed.has(run.runId)) return [];
    framed.add(run.runId);
    const members = run.items.flatMap((id) =>
      cards.filter((member) => member.run === run && member.item.id === id),
    );
    return [
      el(
        "div",
        "b-group",
        groupHead(run),
        ...members.map((member) => ticket(member, controls)),
      ),
    ];
  });
}

function groupHead(run: BoardRun) {
  const tasks = run.now.kind === "known" ? run.now.tasks : [];
  const index = run.items.findIndex((id) =>
    tasks.some(
      (task) => task.title.startsWith(`${id} `) && task.state !== "completed",
    ),
  );
  const total = run.items.length;
  return el(
    "header",
    "b-row b-meta",
    el("b", "", run.pipeline),
    t.progress(index === -1 ? total : index + 1, total),
  );
}

export function laneView(
  lane: Lane,
  cards: Card[],
  controls: Controls,
  options: {
    folded: boolean | null;
    toggle(): void;
    older: boolean;
    more(): void;
  },
) {
  const head =
    options.folded === null
      ? el("div", "b-row b-head")
      : keyed(
          button("b-row b-head", options.toggle, options.folded ? "▸" : "▾"),
          lane,
        );
  if (options.folded !== null)
    head.setAttribute("aria-expanded", String(!options.folded));
  const count = cards.filter((card) => card.reason !== null).length;
  head.append(el("b", "", t[lane]));
  if (count) head.append(el("span", "b-small", t.needs(count)));
  if (lane === "open" && controls.picked.size)
    head.append(el("span", "b-small", t.selected(controls.picked.size)));
  head.append(el("strong", "", String(cards.length)));
  const section = el("section", "b-lane", head);
  controls.drag.lane(lane, section);
  if (options.folded) return section;
  const limited = lane === "done" && !options.older && cards.length > 20;
  const visible = limited ? cards.slice(0, 20) : cards;
  const body = el("div", "b-cards");
  if (!visible.length) body.append(el("span", "b-small", t.none));
  else if (lane === "active") body.append(...grouped(visible, controls));
  else body.append(...visible.map((card) => ticket(card, controls)));
  if (limited) body.append(keyed(button("", options.more, t.older), "older"));
  section.append(body);
  return section;
}
