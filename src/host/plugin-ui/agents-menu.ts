import type { ProjectRequest } from "../ui-facade.contract/index.ts";
import { offersCompanion } from "./editor-navigation.ts";
import { button, el } from "./element.ts";
import { launchCoach, readEvolution } from "./evolution.ts";
import { texts, transport } from "./frame.ts";
import { operatorActions } from "./settings/operator.ts";

export function agentsMenu(project: ProjectRequest, companion: () => void) {
  const t = texts.evolution;
  const trigger = button(
    "t-agents",
    () => (menu.hidden ? open(0) : close()),
    texts.shell.agents,
  );
  trigger.setAttribute("aria-haspopup", "menu");
  trigger.setAttribute("aria-expanded", "false");
  const operator = entry(texts.shell.operator, texts.shell.operatorHint, () =>
    startOperator("operator"),
  );
  const watch = entry(texts.companion.title, texts.companion.hint, companion);
  const detail = el("span", "", t.loading);
  detail.setAttribute("aria-live", "polite");
  let action: (() => void) | null = null;
  let starting = false;
  let operatorStarting = false;
  let revision = 0;
  const coach = entry(t.coach, t.hint, () => action?.());
  coach.append(detail);
  const entries = offersCompanion(transport.identity)
    ? [operator, watch, coach]
    : [operator, coach];
  const menu = el("div", "t-agent-menu", ...entries);
  menu.hidden = true;
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", texts.shell.agents);
  const view = el("div", "t-agent-picker", trigger, menu);
  const operators = operatorActions(view, project);
  const status = el("div", "");
  status.setAttribute("role", "status");
  const feedback = el("div", "t-head-feedback", operators.feedback, status);

  function entry(name: string, hint: string, run: () => void) {
    const item = button(
      "t-agent",
      () => {
        if (item.getAttribute("aria-disabled") === "true") return;
        close();
        trigger.focus();
        run();
      },
      el("strong", "", name),
      el("span", "", hint),
    );
    item.tabIndex = -1;
    item.setAttribute("role", "menuitem");
    return item;
  }

  async function startOperator(target: "setup" | "operator") {
    if (!starting) status.textContent = "";
    setOperatorStarting(true);
    try {
      await operators.launch(target);
    } finally {
      setOperatorStarting(false);
      if (!menu.hidden) void refresh();
    }
  }

  function setOperatorStarting(value: boolean) {
    operatorStarting = value;
    operator.setAttribute("aria-disabled", String(value));
  }

  async function startCoach() {
    starting = true;
    if (!operatorStarting) operators.feedback.hidden = true;
    status.textContent = t.starting;
    const cause = await launchCoach(project);
    status.textContent = cause === null ? t.started : `${t.failed} ${cause}`;
    starting = false;
    if (!menu.hidden) void refresh();
  }

  function showCoach(message: string, run: (() => void) | null) {
    detail.textContent = message;
    action = run;
    coach.setAttribute("aria-disabled", String(run === null));
  }

  async function refresh() {
    const current = ++revision;
    if (starting) return showCoach(t.starting, null);
    showCoach(t.loading, null);
    const state = await readEvolution(project);
    if (current !== revision) return;
    if (typeof state === "string") showCoach(state, null);
    else if (state.trigger.kind === "off")
      showCoach(
        t.setup,
        operatorStarting ? null : () => void startOperator("setup"),
      );
    else if (state.waiting !== null) showCoach(t.pending(state.waiting), null);
    else showCoach("", () => void startCoach());
  }

  function open(index: number) {
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    void refresh();
    entries[index]?.focus();
  }

  function close() {
    revision++;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  }

  trigger.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    open(event.key === "ArrowDown" ? 0 : entries.length - 1);
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      close();
      trigger.focus();
      return;
    }
    const index = entries.indexOf(event.target as HTMLButtonElement);
    const count = entries.length;
    const next = {
      ArrowDown: (index + 1) % count,
      ArrowUp: (index + count - 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      entries[next]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      trigger.focus();
    }
  });
  view.addEventListener("focusout", (event) => {
    if (!view.contains(event.relatedTarget as Node | null)) close();
  });
  return { view, trigger, feedback, close };
}
