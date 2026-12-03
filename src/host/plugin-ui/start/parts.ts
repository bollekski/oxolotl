// The sections of the dialog "Start" (dialog.ts): the choice of mode, the box "Pipeline" with its
// coordinator, steps and the installed agents, the switches, the start conditions, and the single
// session with agent, model, effort, template and prompt. What they show comes from model.ts.
import type {
  AgentOffers,
  AgentPick,
  PipelineLine,
  StartMode,
} from "../../plugin-worker.contract/index.ts";
import { button, el, keyed, loadingNote } from "../element.ts";
import { texts } from "../frame.ts";
import { agentLogo } from "../map/agent-logo.ts";
import { setupFields } from "../setup-fields.ts";
import type {
  CheckView,
  PipelineView,
  StartView,
  StepRow,
  TypedSetup,
} from "./model.ts";

/** What the sections change in the dialog; each redraws but `typed`, so a field keeps its caret. */
export type PartsActions = {
  mode(mode: StartMode): void;
  pipeline(name: string): void;
  /** A step turned on or off for the run. */
  step(id: string, on: boolean): void;
  /** Model and effort of a step typed for the run. */
  setup(id: string, setup: TypedSetup): void;
  worktree(on: boolean): void;
  agent(agent: string): void;
  /** A key in model, effort or prompt, without a redraw; only the foot follows it. */
  typed(field: "model" | "effort" | "prompt", value: string): void;
  template(key: string): void;
};

/** A failure of a list, in the danger tone, with the worker's message. */
export function failureNote(title: string, message: string): HTMLElement {
  return el(
    "div",
    "a-result bad",
    el("strong", "", title),
    el("span", "a-error-text", message),
  );
}

/** Session and run configure a start for this entry; arrows move between them. */
export function modeSwitch(
  view: StartView,
  act: PartsActions,
  busy: boolean,
): HTMLElement {
  const s = texts.start;
  const group = el("div", "sd-modes");
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", s.modeLabel);
  for (const mode of view.modes) {
    const node = keyed(
      button(
        "sd-mode",
        () => act.mode(mode),
        el("strong", "", s.modes[mode]),
        el("span", "", s.modeHint[mode]),
      ),
      `mode:${mode}`,
    );
    node.setAttribute("role", "radio");
    node.setAttribute("aria-checked", String(mode === view.mode));
    node.disabled = busy;
    node.tabIndex = mode === view.mode ? 0 : -1;
    node.addEventListener("keydown", (event) => {
      if (!event.key.startsWith("Arrow")) return;
      event.preventDefault();
      const next = view.modes.find((other) => other !== mode);
      if (next === undefined) return;
      // The redraw focuses the node with the focused one's key: the focus follows the choice.
      node.dataset.key = `mode:${next}`;
      act.mode(next);
    });
    group.append(node);
  }
  return group;
}

function toggle(
  key: string,
  label: string,
  hint: string,
  on: boolean,
  change: (on: boolean) => void,
): HTMLElement {
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = on;
  box.dataset.key = key;
  box.addEventListener("change", () => change(box.checked));
  return el(
    "div",
    "sd-section",
    el("label", "a-switch", box, label),
    el("span", "a-hint", hint),
  );
}

function worktreeSwitch(view: StartView, act: PartsActions): HTMLElement {
  const s = texts.start;
  return toggle(
    "worktree",
    s.worktree,
    s.worktreeHint[view.mode],
    view.worktree,
    act.worktree,
  );
}

/** The box "Pipeline", the switches and the start conditions. */
export function pipelineSection(
  view: StartView,
  act: PartsActions,
): HTMLElement[] {
  return [
    pipelineBox(view.pipeline, act),
    worktreeSwitch(view, act),
    el(
      "div",
      "sd-section",
      el("span", "a-eyebrow", texts.start.checksTitle),
      checksPart(view.checks),
    ),
  ];
}

function pipelineBox(pipeline: PipelineView, act: PartsActions): HTMLElement {
  const s = texts.start;
  const head = el(
    "div",
    "a-card-head",
    el("span", "a-eyebrow", s.pipelineTitle),
  );
  const box = (...body: HTMLElement[]) =>
    el("section", "a-card", head, el("div", "a-card-body", ...body));
  if (pipeline.kind === "loading") return box(loadingNote(s.pipelinesLoading));
  if (pipeline.kind === "error")
    return box(failureNote(s.pipelinesFailed, pipeline.cause));
  const select = document.createElement("select");
  select.className = "a-select";
  select.setAttribute("aria-label", s.pipelineLabel);
  for (const name of pipeline.names) select.append(new Option(name, name));
  select.value = pipeline.chosen.name;
  select.addEventListener("change", () => act.pipeline(select.value));
  return box(
    keyed(select, "pipeline"),
    ...stepsOf(pipeline.chosen, pipeline.steps, act),
    installedLine(pipeline.agents),
  );
}

/** Who coordinates the pipeline, then each step with its switch, model and effort. */
function stepsOf(
  { usable }: PipelineLine,
  rows: StepRow[],
  act: PartsActions,
): HTMLElement[] {
  const s = texts.start;
  if (usable === null) return [el("span", "a-hint", s.unusable)];
  const coordinator = el(
    "ul",
    "sd-steps",
    pickLine(s.coordinator, usable.coordinator),
  );
  coordinator.setAttribute("aria-label", s.coordinator);
  const steps = el("ol", "sd-steps", ...rows.map((row) => stepLine(row, act)));
  steps.setAttribute("aria-label", s.stepsLabel);
  return [coordinator, steps, el("span", "a-hint", s.stepsHint)];
}

function pickLine(name: string, pick: AgentPick): HTMLElement {
  return el(
    "li",
    "sd-step",
    agentLogo(pick.agent),
    el("span", "sd-step-name", name),
    el("span", "", texts.agentName(pick.agent)),
    el("span", "a-tag", texts.start.setup(pick.model, pick.effort)),
  );
}

/** A step: its switch (none for the fix step), its agent, and model and effort for this run. */
function stepLine(row: StepRow, act: PartsActions): HTMLElement {
  const s = texts.start;
  const name =
    row.on === null
      ? el("span", "sd-step-name", s.fixStep(row.id))
      : stepSwitch(row.id, row.on, act);
  return el(
    "li",
    "sd-step sd-step-setup",
    el(
      "div",
      "sd-step-head",
      name,
      agentLogo(row.agent),
      el("span", "", texts.agentName(row.agent)),
    ),
    setupFields(row, (setup) => act.setup(row.id, setup)),
  );
}

function stepSwitch(id: string, on: boolean, act: PartsActions): HTMLElement {
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = on;
  box.dataset.key = `step:${id}`;
  box.setAttribute("aria-label", texts.start.stepOn(id));
  box.addEventListener("change", () => act.step(id, box.checked));
  return el("label", "a-switch sd-step-name", box, id);
}

function installedLine(agents: AgentOffers): HTMLElement {
  const s = texts.start;
  if (agents.kind === "error")
    return el("span", "sd-why", `${s.agentsFailed}: ${agents.cause}`);
  const tags =
    agents.agents.length === 0
      ? [el("span", "a-hint", s.noneInstalled)]
      : agents.agents.map(({ agent }) =>
          el("span", "a-tag", texts.agentName(agent)),
        );
  return el("div", "a-tags", el("span", "a-hint", s.installed), ...tags);
}

function checksPart(checks: CheckView): HTMLElement {
  const s = texts.start;
  switch (checks.kind) {
    case "none":
    case "checking":
      return loadingNote(s.checking);
    case "error":
      return failureNote(s.checksFailed, checks.cause);
    case "list": {
      if (checks.missing.length === 0)
        return el("span", "a-hint", s.allMet(checks.met));
      const rows = checks.missing.map(({ label, reason }) => {
        const mark = el("span", "a-pre-mark bad", "✕");
        mark.setAttribute("role", "img");
        mark.setAttribute("aria-label", texts.compose.preMissing);
        return el(
          "div",
          "a-pre",
          mark,
          el(
            "div",
            "a-pre-text",
            el("span", "", label),
            el("span", "a-pre-why", reason),
          ),
        );
      });
      const met =
        checks.met === 0 ? [] : [el("span", "a-hint", s.met(checks.met))];
      return el("div", "sd-section", ...rows, ...met);
    }
  }
}

/** Agent, model and effort, the template and the prompt of a single session, and the switch. */
export function singleSection(
  view: StartView,
  act: PartsActions,
): HTMLElement[] {
  const s = texts.start;
  const faults = [
    ...(view.settingsFault === null
      ? []
      : [failureNote(s.settingsFailed, view.settingsFault)]),
    ...(view.templatesFailure === null
      ? []
      : [failureNote(s.templatesFailed, view.templatesFailure)]),
  ];
  return [
    ...faults,
    agentPart(view, act),
    templatePart(view, act),
    promptPart(view, act),
    worktreeSwitch(view, act),
  ];
}

function agentPart(view: StartView, act: PartsActions): HTMLElement {
  const s = texts.start;
  const { agents } = view;
  switch (agents.kind) {
    case "loading":
      return loadingNote(s.pipelinesLoading);
    case "error":
      return failureNote(s.agentsFailed, agents.cause);
    case "none":
      return failureNote(s.lockNoAgent, s.noAgent);
    case "ok": {
      const select = document.createElement("select");
      select.className = "a-select";
      for (const agent of agents.agents)
        select.append(new Option(texts.agentName(agent), agent));
      select.value = agents.chosen;
      select.addEventListener("change", () => act.agent(select.value));
      const agent = el(
        "label",
        "sd-field",
        el("span", "", s.agentLabel),
        el(
          "span",
          "sd-agent",
          agentLogo(agents.chosen),
          keyed(select, "agent"),
        ),
      );
      return el(
        "div",
        "sd-fields",
        agent,
        textField("model", s.modelLabel, view.model, act),
        textField("effort", s.effortLabel, view.effort, act),
      );
    }
  }
}

function textField(
  field: "model" | "effort",
  label: string,
  value: string,
  act: PartsActions,
): HTMLElement {
  const input = document.createElement("input");
  input.type = "text";
  input.value = value;
  input.placeholder = texts.start.agentDefault;
  input.spellcheck = false;
  input.addEventListener("input", () => act.typed(field, input.value));
  return el("label", "sd-field", el("span", "", label), keyed(input, field));
}

function templatePart(view: StartView, act: PartsActions): HTMLElement {
  const s = texts.start;
  if (view.templates.length === 0)
    return el(
      "div",
      "sd-field",
      el("span", "", s.templateLabel),
      el("span", "a-hint", s.noTemplates),
    );
  const select = document.createElement("select");
  select.className = "a-select";
  for (const { key, label } of view.templates)
    select.append(new Option(label, key));
  if (view.template !== null) select.value = view.template;
  select.addEventListener("change", () => act.template(select.value));
  return el(
    "label",
    "sd-field",
    el("span", "", s.templateLabel),
    keyed(select, "template"),
  );
}

function promptPart(view: StartView, act: PartsActions): HTMLElement {
  const s = texts.start;
  const area = document.createElement("textarea");
  area.value = view.prompt;
  area.spellcheck = false;
  area.addEventListener("input", () => act.typed("prompt", area.value));
  return el(
    "label",
    "sd-field",
    el("span", "", s.promptLabel),
    keyed(area, "prompt"),
    el("span", "a-hint", s.promptHint),
  );
}
