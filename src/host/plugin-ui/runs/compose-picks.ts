// The cards of the right column of the dialog "Compose run": the selection in its order with its
// steps, the pipeline with the switch "Create worktree", the parameters with the model and effort
// per step, and the start conditions.
// What they show comes from compose-model.ts; compose-dialog.ts holds their state and redraws.

import { button, el } from "../element.ts";
import { texts } from "../frame.ts";
import { agentLogo } from "../map/agent-logo.ts";
import { setupFields } from "../setup-fields.ts";
import type { SetupRow } from "../step-setups.ts";
import {
  type Compose,
  type ComposeView,
  move,
  type Pick,
  type PreRow,
  type PreView,
  toggle,
  toggleStep,
  toggleStepsAll,
  typeSetup,
} from "./compose-model.ts";

/** The state of the dialog the cards read and set; compose-dialog.ts owns it. */
type CardsHost = {
  compose: Compose;
  /** The id whose grip the pointer holds. */
  drag: string | null;
  paramsOpen: boolean;
  /** Whether the met start conditions show. */
  preOpen: boolean;
  /** Whether the list of the lost ids is open; a redraw keeps it. */
  droppedOpen: boolean;
};

/** What the cards call in the dialog. */
export type CardsActions = {
  change: (compose: Compose) => void;
  /** Another pipeline: other steps and start conditions. */
  pickPipeline: (pipeline: string) => void;
  draw: () => void;
  /** After a key in a field: the field keeps its focus, only what follows from it is redrawn. */
  typed: (max: string) => void;
};

function cardHead(title: string, ...rest: HTMLElement[]): HTMLElement {
  return el("div", "a-card-head", el("span", "a-eyebrow", title), ...rest);
}

/** A step after the first, pressed while the row gets it. */
function chip(
  pick: Pick,
  step: string,
  on: boolean,
  host: CardsHost,
  act: CardsActions,
): HTMLElement {
  const node = button(
    "a-chip",
    () => act.change(toggleStep(host.compose, step, pick.id)),
    step,
  );
  node.dataset.key = `chip:${step}:${pick.id}`;
  node.setAttribute("aria-pressed", String(on));
  node.setAttribute("aria-label", texts.compose.chipLabel(step, pick.title));
  return node;
}

function grip(
  pick: Pick,
  index: number,
  host: CardsHost,
  act: CardsActions,
): HTMLButtonElement {
  const node = el("button", "a-grip", "⋮⋮");
  node.type = "button";
  node.dataset.key = `grip:${pick.id}`;
  node.setAttribute("aria-label", texts.compose.grip(pick.title));
  node.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const to = index + (event.key === "ArrowUp" ? -1 : 1);
    act.change({ ...host.compose, ids: move(host.compose.ids, index, to) });
  });
  // The row is redrawn while it moves, so the document follows the pointer, not the grip.
  node.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    node.focus();
    host.drag = pick.id;
    act.draw();
  });
  return node;
}

function pickRow(
  pick: Pick,
  index: number,
  host: CardsHost,
  act: CardsActions,
): HTMLElement {
  const c = texts.compose;
  const remove: HTMLButtonElement = button(
    "a-x",
    () => {
      // The focus stays in the list: on the next row's ×, else the one before; the redraw keeps it by key.
      const row = remove.closest("li");
      const next = row?.nextElementSibling ?? row?.previousElementSibling;
      next?.querySelector<HTMLElement>(".a-x")?.focus();
      act.change(toggle(host.compose, pick.id));
    },
    "×",
  );
  remove.dataset.key = `remove:${pick.id}`;
  remove.setAttribute("aria-label", c.remove(pick.title));
  const title = el("span", "a-line-title", pick.title);
  title.title = pick.title;
  const classes = [
    "a-line a-pick",
    host.drag === pick.id ? "drag" : "",
    pick.why === null ? "" : "bad",
  ];
  const line = el(
    "div",
    classes.filter(Boolean).join(" "),
    grip(pick, index, host, act),
    el("span", "a-pos", String(pick.pos)),
    title,
    el("span", "a-line-grow"),
    ...(pick.mark === null ? [] : [el("span", "a-mark", pick.mark)]),
    el(
      "span",
      "a-quiet a-pick-acts",
      el("span", "a-id", pick.id),
      ...pick.chips.map(({ step, on }) => chip(pick, step, on, host, act)),
      remove,
    ),
  );
  const row = el(
    "li",
    "a-pick-box",
    line,
    ...(pick.why === null ? [] : [el("span", "a-pick-why", pick.why)]),
  );
  row.dataset.pick = pick.id;
  return row;
}

/** "Steps per work item:" with one button per step after the first, above the list. */
function stepBar(
  view: ComposeView,
  host: CardsHost,
  act: CardsActions,
): HTMLElement[] {
  if (view.picks.length === 0 || view.stepButtons.length === 0) return [];
  const buttons = view.stepButtons.map(({ key, steps, label, action, all }) => {
    const flip = button(
      "a-chip",
      () => act.change(toggleStepsAll(host.compose, steps)),
      label,
    );
    flip.dataset.key = `all:${key}`;
    flip.setAttribute("aria-pressed", String(all));
    flip.setAttribute("aria-label", `${label}. ${action}`);
    flip.title = action;
    return flip;
  });
  const hint = el("span", "a-hint", texts.compose.stepsPerItem);
  return [el("div", "a-card-bar", hint, ...buttons)];
}

/** The ids of the last start that are gone, counted in one line that opens to list them. */
function droppedBar(
  dropped: ComposeView["dropped"],
  host: CardsHost,
): HTMLElement[] {
  if (dropped === null) return [];
  const list = el("ul", "", ...dropped.ids.map((id) => el("li", "", id)));
  const details = document.createElement("details");
  details.className = "a-dropped a-hint";
  const summary = el("summary", "", dropped.text);
  summary.dataset.key = "dropped";
  details.append(summary, list);
  details.open = host.droppedOpen;
  details.addEventListener("toggle", () => {
    host.droppedOpen = details.open;
  });
  return [el("div", "a-card-bar", details)];
}

export function picksCard(
  view: ComposeView,
  host: CardsHost,
  act: CardsActions,
): HTMLElement {
  const c = texts.compose;
  const head = cardHead(
    c.picksTitle,
    el("span", "a-num", String(view.picks.length)),
    el("span", "a-grow"),
  );
  if (view.picks.length > 0) head.append(el("span", "a-hint", c.reorderHint));
  const list = el(
    "ol",
    "a-picked",
    ...view.picks.map((pick, index) => pickRow(pick, index, host, act)),
  );
  list.setAttribute("aria-label", c.picksOrder);
  const empty = el(
    "div",
    "a-drop-empty",
    el("span", "", c.noPicksTitle),
    el("span", "a-hint", c.noPicksHint),
  );
  const card = el(
    "section",
    "a-card",
    head,
    ...droppedBar(view.dropped, host),
    ...stepBar(view, host, act),
    view.picks.length === 0 ? empty : list,
  );
  card.setAttribute("aria-label", c.picksTitle);
  return card;
}

/** The choice of the pipeline with its steps, and whether the run gets a worktree. */
export function pipelineCard(
  view: ComposeView,
  pipelines: string[],
  host: CardsHost,
  act: CardsActions,
): HTMLElement {
  const c = texts.compose;
  const select = document.createElement("select");
  select.className = "a-select";
  select.dataset.key = "pipeline";
  select.setAttribute("aria-label", c.pipelineLabel);
  for (const name of pipelines) select.append(new Option(name, name));
  select.value = host.compose.pipeline;
  select.addEventListener("change", () => act.pickPipeline(select.value));
  const worktree = document.createElement("input");
  worktree.type = "checkbox";
  worktree.checked = host.compose.worktree;
  worktree.dataset.key = "worktree";
  worktree.addEventListener("change", () =>
    act.change({ ...host.compose, worktree: worktree.checked }),
  );
  const body = el(
    "div",
    "a-card-body",
    select,
    ...(view.steps.length === 0
      ? []
      : [el("span", "a-hint", c.steps(view.steps))]),
    el("label", "a-switch", worktree, c.worktree),
    el("span", "a-hint", c.worktreeHint),
    ...(host.compose.worktree ? parallelSwitch(host, act) : []),
  );
  return el("section", "a-card", cardHead(c.pipelineTitle), body);
}

/** The switch "Parallel", offered only with a worktree: each parallel run needs one. */
function parallelSwitch(host: CardsHost, act: CardsActions): HTMLElement[] {
  const c = texts.compose;
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = host.compose.parallel;
  box.dataset.key = "parallel";
  box.addEventListener("change", () =>
    act.change({ ...host.compose, parallel: box.checked }),
  );
  return [
    el("label", "a-switch", box, c.parallel),
    el("span", "a-hint", c.parallelHint),
  ];
}

export function paramsCard(
  view: ComposeView,
  host: CardsHost,
  act: CardsActions,
): HTMLElement {
  const c = texts.compose;
  const flip = button(
    "a-btn ghost sm",
    () => {
      host.paramsOpen = !host.paramsOpen;
      act.draw();
    },
    host.paramsOpen ? c.collapse : c.change,
  );
  flip.dataset.key = "params";
  flip.setAttribute("aria-expanded", String(host.paramsOpen));
  const summary =
    view.tags.length === 0
      ? el("span", "a-hint", c.noTags)
      : el(
          "div",
          "a-tags",
          ...view.tags.map((tag) => el("span", "a-tag", tag)),
        );
  const head = cardHead(
    c.paramsTitle,
    ...(host.paramsOpen ? [] : [summary]),
    el("span", "a-grow"),
    flip,
  );
  if (!host.paramsOpen) return el("section", "a-card", head);
  const input = document.createElement("input");
  input.type = "text";
  input.inputMode = "numeric";
  input.value = host.compose.max;
  input.dataset.key = "max";
  input.addEventListener("input", () => act.typed(input.value));
  const field = el("label", "a-field", el("span", "", c.max), input);
  return el(
    "section",
    "a-card",
    head,
    el(
      "div",
      "a-card-body",
      el("div", "a-form", field),
      ...setupsPart(view.setups, host, act),
    ),
  );
}

/** Model and effort of each step for this run, the fix step last; nothing while the pipeline is unknown. */
function setupsPart(
  rows: SetupRow[],
  host: CardsHost,
  act: CardsActions,
): HTMLElement[] {
  if (rows.length === 0) return [];
  const c = texts.compose;
  const line = (row: SetupRow) =>
    el(
      "li",
      "sd-step sd-step-setup",
      el(
        "div",
        "sd-step-head",
        el(
          "span",
          "sd-step-name",
          row.kind === "fix" ? texts.start.fixStep(row.id) : row.id,
        ),
        agentLogo(row.agent),
        el("span", "", texts.agentName(row.agent)),
      ),
      setupFields(row, (setup) =>
        act.change(typeSetup(host.compose, row.id, setup)),
      ),
    );
  const list = el("ol", "sd-steps", ...rows.map(line));
  list.setAttribute("aria-label", c.setupsTitle);
  return [
    el(
      "div",
      "sd-section",
      el("span", "a-eyebrow", c.setupsTitle),
      list,
      el("span", "a-hint", c.setupsHint),
    ),
  ];
}

function preRow(row: PreRow): HTMLElement {
  const c = texts.compose;
  const mark = el(
    "span",
    row.ok ? "a-pre-mark ok" : "a-pre-mark bad",
    row.ok ? "✓" : "✕",
  );
  mark.setAttribute("role", "img");
  mark.setAttribute("aria-label", row.ok ? c.preOk : c.preMissing);
  const text = el("div", "a-pre-text", el("span", "", row.label));
  if (row.reason !== null) text.append(el("span", "a-pre-why", row.reason));
  return el("div", "a-pre", mark, text);
}

/** What the head says next to the title: the met conditions in a line, the button that shows them. */
function preSummary(
  pre: Extract<PreView, { kind: "list" }>,
  host: CardsHost,
  act: CardsActions,
): HTMLElement[] {
  const c = texts.compose;
  if (pre.metText === null) return [];
  const flip = button(
    "a-btn ghost sm",
    () => {
      host.preOpen = !host.preOpen;
      act.draw();
    },
    host.preOpen ? c.preHide : c.preShow,
  );
  flip.dataset.key = "pre-open";
  flip.setAttribute("aria-expanded", String(host.preOpen));
  const met = el(
    "span",
    "a-hint a-pre-sum",
    el("span", "a-pre-mark ok", "✓"),
    pre.metText,
  );
  return [met, el("span", "a-grow"), flip];
}

/** The start conditions: what is missing always, what is met on request; nothing while there is nothing to check. */
export function preCard(
  pre: PreView,
  host: CardsHost,
  act: CardsActions,
): HTMLElement[] {
  const c = texts.compose;
  switch (pre.kind) {
    case "none":
      return [];
    case "checking": {
      const wait = el(
        "span",
        "a-hint a-pre-sum",
        el("span", "a-spin"),
        c.checking,
      );
      return [el("section", "a-card", cardHead(c.preTitle, wait))];
    }
    case "bad": {
      const body = el("div", "a-card-body", el("span", "a-bad-text", pre.text));
      return [el("section", "a-card", cardHead(c.preTitle), body)];
    }
    case "list": {
      const shown = [...pre.missing, ...(host.preOpen ? pre.met : [])];
      const head = cardHead(c.preTitle, ...preSummary(pre, host, act));
      const body =
        shown.length === 0
          ? []
          : [el("div", "a-card-body", ...shown.map(preRow))];
      return [el("section", "a-card", head, ...body)];
    }
  }
}
