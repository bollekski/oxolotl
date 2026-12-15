// The sections of the dialog "Start" (dialog.ts): the choice of mode, the box "Pipeline" with its
// coordinator, steps and the installed agents, the switches, the start conditions, and the single
// session with agent, model, effort, template and prompt. What they show comes from model.ts.
import type { AgentPick, StartMode } from "../../ui-facade.contract/index.ts";
import { button, el, keyed, loadingNote } from "../element.ts";
import { texts } from "../frame.ts";
import { agentLogo } from "../map/agent-logo.ts";
import { combo, setupFields } from "../setup-fields.ts";
import type { AgentRow } from "../step-setups.ts";
import { effortsFor, fieldValue } from "../step-setups.ts";
import type {
  CheckView,
  PipelineView,
  StartView,
  StepRow,
  TypedSetup,
} from "./model.ts";

/** What the sections change in the dialog. Field edits update the summary and start action in place. */
export type PartsActions = {
  mode(mode: StartMode): void;
  pipeline(name: string): void;
  /** A step turned on or off for the run. */
  step(id: string, on: boolean): void;
  expand(id: string, expanded: boolean): void;
  /** The agent of a step or the coordinator picked for the run. */
  role(id: string, agent: string): void;
  /** Model and effort of a step or the coordinator typed for the run. */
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
      button("sd-mode", () => act.mode(mode), s.modes[mode]),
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

function worktreeSwitch(view: StartView, act: PartsActions): HTMLElement {
  const box = el("input", "");
  box.type = "checkbox";
  box.checked = view.worktree;
  box.dataset.key = "worktree";
  box.addEventListener("change", () => act.worktree(box.checked));
  return el("label", "a-switch", box, texts.start.worktree);
}

export function pipelineSection(
  view: StartView,
  act: PartsActions,
  expanded: ReadonlySet<string>,
): HTMLElement[] {
  return [
    ...pipelineParts(view.pipeline, act, expanded),
    worktreeSwitch(view, act),
    ...checksPart(view.checks),
  ];
}

function pipelineParts(
  pipeline: PipelineView,
  act: PartsActions,
  expanded: ReadonlySet<string>,
): HTMLElement[] {
  const s = texts.start;
  switch (pipeline.kind) {
    case "loading":
      return [loadingNote(s.pipelinesLoading)];
    case "empty":
      return [el("p", "a-result", s.pipelinesEmpty)];
    case "error":
      return [
        failureNote(s.pipelinesFailed, `${pipeline.cause} ${s.pipelinesNext}`),
      ];
  }
  const select = el("select", "a-select");
  for (const name of pipeline.names) select.append(new Option(name, name));
  select.value = pipeline.chosen.name;
  select.addEventListener("change", () => act.pipeline(select.value));
  return [
    el("label", "sd-field", s.pipelineTitle, keyed(select, "pipeline")),
    stepsOf(pipeline, act, expanded),
  ];
}

function summaryOf({ agent, model, effort }: AgentPick): string {
  return `${texts.agentName(agent)} · ${texts.start.setup(model, effort)}`;
}

function stepsOf(
  { coordinator, steps, agents }: Extract<PipelineView, { kind: "ok" }>,
  act: PartsActions,
  expanded: ReadonlySet<string>,
): HTMLElement {
  const s = texts.start;
  if (coordinator === null) return el("p", "a-hint", s.unusable);
  const list = el(
    "ol",
    "sd-steps",
    el(
      "li",
      "sd-step",
      roleDetails(coordinator, s.coordinator, agents, act, expanded),
    ),
    ...steps.map((row) => stepLine(row, agents, act, expanded)),
  );
  list.setAttribute("aria-label", s.stepsLabel);
  return list;
}

function stepLine(
  row: StepRow,
  agents: string[],
  act: PartsActions,
  expanded: ReadonlySet<string>,
): HTMLElement {
  const name = row.on === null ? texts.start.fixStep(row.id) : row.id;
  return el(
    "li",
    row.on === null ? "sd-step" : "sd-step sd-step-ordinary",
    roleDetails(row, name, agents, act, expanded),
    ...(row.on === null ? [] : [stepSwitch(row.id, row.on, act)]),
  );
}

/** The coordinator or a step: collapsed, its summary; expanded, its agent, model and effort. */
function roleDetails(
  row: AgentRow,
  name: string,
  agents: string[],
  act: PartsActions,
  expanded: ReadonlySet<string>,
): HTMLElement {
  const summary = el("span", "sd-summary");
  const showSummary = ({ model, effort }: TypedSetup) => {
    summary.textContent = summaryOf({
      agent: row.agent,
      model: fieldValue(model),
      effort: fieldValue(effort),
    });
  };
  showSummary(row);
  const details = el("details", "sd-step-details");
  const heading = keyed(
    el("summary", "sd-step-summary", el("span", "sd-step-name", name), summary),
    `expand:${row.id}`,
  );
  const update = (setup: TypedSetup) => {
    showSummary(setup);
    act.setup(row.id, setup);
  };
  details.open = expanded.has(row.id);
  details.append(
    heading,
    setupFields(row, update, update, agentField(row, agents, act)),
  );
  heading.addEventListener("click", (event) => {
    event.preventDefault();
    details.open = !details.open;
    act.expand(row.id, details.open);
  });
  return details;
}

/** The installed agents, and the row's own one when it is not installed, so the select can show it. */
function agentField(
  row: AgentRow,
  agents: string[],
  act: PartsActions,
): HTMLElement {
  const select = document.createElement("select");
  select.className = "a-select";
  for (const agent of agents)
    select.append(new Option(texts.agentName(agent), agent));
  if (!agents.includes(row.agent))
    select.append(
      new Option(
        texts.pipelines.notInstalled(texts.agentName(row.agent)),
        row.agent,
      ),
    );
  select.value = row.agent;
  select.addEventListener("change", () => act.role(row.id, select.value));
  return el(
    "label",
    "sd-field",
    el("span", "", texts.start.agentLabel),
    el(
      "span",
      "sd-agent",
      agentLogo(row.agent),
      keyed(select, `agent:${row.id}`),
    ),
  );
}

function stepSwitch(id: string, on: boolean, act: PartsActions): HTMLElement {
  const box = el("input", "");
  box.type = "checkbox";
  box.checked = on;
  box.dataset.key = `step:${id}`;
  box.setAttribute("aria-label", texts.start.stepOn(id));
  box.addEventListener("change", () => act.step(id, box.checked));
  return el("label", "sd-step-switch", box);
}

function checksPart(checks: CheckView): HTMLElement[] {
  const s = texts.start;
  switch (checks.kind) {
    case "none":
      return [];
    case "checking":
      return [loadingNote(s.checking)];
    case "error":
      return [failureNote(s.checksFailed, checks.cause)];
    case "list": {
      if (checks.missing.length === 0) return [];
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
      return [el("div", "sd-section", ...rows, ...met)];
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
    promptPart(view, act, [templatePart(view, act)]),
    agentPart(view, act),
    worktreeSwitch(view, act),
  ];
}

/** The talk with the user: the prompt and who answers it. */
export function talkSection(view: StartView, act: PartsActions): HTMLElement[] {
  return [
    ...(view.settingsFault === null
      ? []
      : [failureNote(texts.start.settingsFailed, view.settingsFault)]),
    promptPart(view, act, []),
    agentPart(view, act),
  ];
}

function agentPart(view: StartView, act: PartsActions): HTMLElement {
  const s = texts.start;
  const { agents } = view;
  switch (agents.kind) {
    case "loading":
      return loadingNote(s.lockAgentsLoading);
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
      let model = view.model;
      const changeModel = (value: string) => {
        model = value;
        act.typed("model", value);
      };
      const changeEffort = (value: string) => act.typed("effort", value);
      return el(
        "div",
        "sd-fields",
        agent,
        combo({
          label: s.modelLabel,
          key: "model",
          value: model,
          placeholder: s.agentDefault,
          options: agents.offer.models,
          commit: changeModel,
          typed: changeModel,
        }),
        combo({
          label: s.effortLabel,
          key: "effort",
          value: view.effort,
          placeholder: s.agentDefault,
          get options() {
            return effortsFor(agents.offer, model) ?? [];
          },
          commit: changeEffort,
          typed: changeEffort,
        }),
      );
    }
  }
}

function templatePart(view: StartView, act: PartsActions): HTMLElement {
  const s = texts.start;
  if (view.templatesLoading) return loadingNote(s.lockSettingsLoading);
  if (view.templates.length === 0) return el("span", "a-hint", s.noTemplates);
  const select = document.createElement("select");
  select.className = "a-select";
  select.setAttribute("aria-label", s.templateLabel);
  for (const { key, label } of view.templates)
    select.append(new Option(label, key));
  if (view.template !== null) select.value = view.template;
  select.addEventListener("change", () => act.template(select.value));
  return keyed(select, "template");
}

function promptPart(
  view: StartView,
  act: PartsActions,
  templates: HTMLElement[],
): HTMLElement {
  const s = texts.start;
  const label = el("label", "sd-prompt-label", s.promptLabel);
  label.htmlFor = "sd-prompt";
  const area = el("textarea", "");
  area.id = label.htmlFor;
  area.value = view.prompt;
  area.spellcheck = false;
  area.addEventListener("input", () => act.typed("prompt", area.value));
  return el("div", "sd-prompt", label, ...templates, keyed(area, "prompt"));
}
