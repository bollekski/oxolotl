import type { EditablePipeline } from "../../ui-facade.contract/index.ts";
import { button, el, keyed, outline } from "../element.ts";
import { texts } from "../frame.ts";
import { typeIcon } from "../requirements/icons.ts";
import type { Actions } from "./actions.ts";
import type { gestures } from "./drag.ts";
import type { Card, Lane } from "./model.ts";
import type { Pending } from "./moves.ts";
import { cardStatus, grouped, progress } from "./presentation.ts";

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

function status(card: Card) {
  const foot = el("div", "b-small");
  const { steps, current, detail, sign, reason } = cardStatus(card, texts);
  if (card.lane === "active")
    foot.append(
      el(
        "div",
        "b-row",
        ...steps.map((step) =>
          el("span", step.current ? "b-current" : "", step.label),
        ),
      ),
    );
  if (detail) foot.append(el("div", current ? "b-current" : "", detail));
  if (reason)
    foot.append(
      el(
        "div",
        "b-reason",
        el(
          "span",
          "b-sign",
          sign === "branch" ? outline(24, branchOutline) : sign,
        ),
        el("span", "", reason),
      ),
    );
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

function frames(cards: Card[], controls: Controls) {
  return grouped(cards, controls.actions).flatMap(({ members, start, run }) => {
    const nodes = members.map((member) => ticket(member, controls));
    if (!run && !start) return nodes;
    if (start)
      return [el("div", "b-group", startControls(start, controls), ...nodes)];
    if (!run) throw new Error(t.reload);
    const head = el(
      "header",
      "b-row b-meta",
      el("b", "", run.pipeline),
      progress(run, t),
    );
    return [el("div", "b-group", head, ...nodes)];
  });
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
  else if (lane === "active") body.append(...frames(visible, controls));
  else body.append(...visible.map((card) => ticket(card, controls)));
  if (limited) body.append(keyed(button("", options.more, t.older), "older"));
  section.append(body);
  return section;
}
