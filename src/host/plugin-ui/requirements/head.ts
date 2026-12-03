// The toolbar of the Requirements page: tabs, search, chips, the signal of the check
// and the uncommitted files with its findings, and "New".
import type { Finding } from "../../../logic/work.contract/index.ts";
import { button, el } from "../element.ts";
import { texts } from "../frame.ts";
import { workspaceMessage } from "../workspace-message.ts";
import type { ChipKey, PageView, Signal, TabKey } from "./model.ts";
import { keyed } from "./rows.ts";

type HeadActions = {
  tab: (tab: TabKey) => void;
  /** Turns the chip on, or off when it is on. */
  chip: (chip: ChipKey) => void;
  /** Opens or closes the findings under the signal. */
  findings: () => void;
  /** "New": the dialog that captures. */
  create: () => void;
  open: (id: string) => void;
  sourceControl: () => void;
};

/** What the head holds besides the view: built once, so a redraw keeps them. */
export type HeadParts = {
  search: HTMLInputElement;
};

/** The head row and, while the signal is open, its findings below it. */
export function head(
  view: PageView,
  parts: HeadParts,
  actions: HeadActions,
): HTMLElement[] {
  const t = texts.requirements;
  const tabs = el(
    "div",
    "r-tabs",
    ...view.tabs.map(({ key, open }) => {
      const on = key === view.list.tab;
      const node = keyed(
        button(
          on ? "r-tab on" : "r-tab",
          () => actions.tab(key),
          t.tabs[key],
          el("span", "r-count", String(open)),
        ),
        `tab:${key}`,
      );
      node.setAttribute("role", "tab");
      node.setAttribute("aria-selected", String(on));
      return node;
    }),
  );
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", t.tabsLabel);
  const create = keyed(
    button("r-btn primary", actions.create, t.create),
    "create",
  );
  create.title = t.createHint;
  const { signal } = view;
  const row = el(
    "div",
    "r-head",
    tabs,
    // Search and chips filter the tree, so they show on the tab "Tree" only.
    ...(view.list.tab === "tree" ? [parts.search, chips(view, actions)] : []),
    el(
      "div",
      "r-head-end",
      ...(signal.level === "none"
        ? []
        : [signalButton(signal, view.findingsOpen, actions.findings)]),
      create,
    ),
  );
  return view.findingsOpen && signal.level !== "none"
    ? [row, findings(view, actions)]
    : [row];
}

function chips(view: PageView, actions: HeadActions): HTMLElement {
  const t = texts.requirements;
  const group = el(
    "div",
    "r-chips",
    ...view.chips.map(({ key, count }) => {
      const node = keyed(
        button(
          "r-chip",
          () => actions.chip(key),
          t.chips[key],
          el("span", "r-n", String(count)),
        ),
        `chip:${key}`,
      );
      node.setAttribute("aria-pressed", String(key === view.chip));
      node.title = t.chipHint;
      return node;
    }),
  );
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", t.chipsLabel);
  return group;
}

function signalButton(
  signal: Exclude<Signal, { level: "none" }>,
  open: boolean,
  press: () => void,
): HTMLElement {
  const label = texts.requirements.signal[signal.level](signal.count);
  const node = keyed(
    button(`r-signal ${signal.level}`, press, String(signal.count)),
    "signal",
  );
  node.title = label;
  node.setAttribute("aria-label", label);
  node.setAttribute("aria-expanded", String(open));
  node.setAttribute("aria-controls", "r-findings");
  return node;
}

function failed(title: string, cause: string): HTMLElement {
  return el("div", "r-error", el("strong", "", title), cause);
}

/** What the signal stands for: the findings and the uncommitted files, or why either failed. */
function findings(view: PageView, actions: HeadActions): HTMLElement {
  const node = el(
    "div",
    view.signal.level === "error" ? "r-findings danger" : "r-findings",
    ...findingParts(view, actions),
  );
  node.id = "r-findings";
  return node;
}

function findingParts(view: PageView, actions: HeadActions): HTMLElement[] {
  const t = texts.requirements;
  const { details } = view;
  if (details === null) return [];
  if (details.kind === "error") return [failed(t.detailsFailed, details.cause)];
  if (details.kind === "no-workspace") {
    const { cause, next } = workspaceMessage(details.problem);
    return [failed(t.detailsFailed, `${cause} ${next}`)];
  }
  const { check, uncommitted, workDir } = details;
  const parts: HTMLElement[] = [];
  if (check.kind === "error") parts.push(failed(t.check.failed, check.cause));
  else if (check.findings.length > 0)
    parts.push(checkFindings(check.findings, actions));
  if (uncommitted.kind === "error")
    parts.push(failed(t.uncommitted.failed, uncommitted.cause));
  else if (workDir !== null && uncommitted.count > 0)
    parts.push(
      el(
        "div",
        "r-finding",
        el(
          "div",
          "r-finding-title",
          t.uncommitted.title(uncommitted.count, workDir),
        ),
        el(
          "div",
          "r-finding-foot",
          keyed(
            button("r-btn", actions.sourceControl, t.uncommitted.show),
            "sourceControl",
          ),
          el("span", "r-hint", t.uncommitted.hint),
        ),
      ),
    );
  return parts;
}

/** Cause and next step of a finding in the editor's language. */
function messageOfFinding(finding: Finding): string {
  const word = texts.requirements.check.findings[finding.rule] as (
    finding: Finding,
  ) => string;
  return word(finding);
}

/** The findings of the check, each opening the file of its entry. */
function checkFindings(list: Finding[], actions: HeadActions): HTMLElement {
  const t = texts.requirements;
  const errors = list.filter((finding) => finding.severity === "error").length;
  const lines = list.map((finding, index) => {
    const line = keyed(
      button(
        "r-finding-line",
        () => actions.open(finding.id),
        `${t.check.severity[finding.severity]} ${finding.id}: ${messageOfFinding(finding)}`,
      ),
      `finding:${index}`,
    );
    line.title = t.row.openHint;
    return line;
  });
  return el(
    "div",
    "r-finding",
    el(
      "div",
      errors > 0 ? "r-finding-title danger" : "r-finding-title",
      t.check.title(errors, list.length - errors),
    ),
    el("div", "r-finding-lines", ...lines),
    el("span", "r-hint", t.check.hint),
  );
}

/** The search field of the head: `/` focuses it from outside a field, Escape empties it. */
export function searchField(changed: () => void): HTMLInputElement {
  const t = texts.requirements;
  const node = el("input", "r-input r-search");
  node.type = "search";
  node.placeholder = t.search;
  node.setAttribute("aria-label", t.searchLabel);
  keyed(node, "search");
  node.addEventListener("input", changed);
  node.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || node.value === "") return;
    event.preventDefault();
    node.value = "";
    changed();
  });
  return node;
}
