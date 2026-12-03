// The page "Pipelines" of the editor (editor.ts mounts it under its navigation): one pipeline at a
// time, its coordinator and each step with agent, model and effort. Model and effort are
// comboboxes over what the runner offers for the installed agent; free text stays allowed. A step
// shows its step file and the other pipelines a change reaches. What it
// decides comes from model.ts, this module builds the DOM and talks to the worker.
import {
  type AgentOffer,
  type AgentOffers,
  type AgentSetup,
  type EditablePipeline,
  type PipelinesSetups,
  type ProjectRequest,
  pipelineRequests,
  type SetupsSaved,
  type StepSetup,
} from "../../plugin-worker.contract/index.ts";
import { button, el, loadingNote } from "../element.ts";
import { frame, messageOf, texts } from "../frame.ts";
import { agentLogo } from "../map/agent-logo.ts";
import { operatorActions } from "../settings/operator.ts";
import { combo } from "../setup-fields.ts";
import { fieldValue } from "../step-setups.ts";
import { workspaceMessage } from "../workspace-message.ts";
import {
  draftOf,
  effortOpen,
  effortWithoutModel,
  offerOf,
  type SetupsDraft,
  saveRequestOf,
  withAgent,
} from "./model.ts";

export const PIPELINES_CSS = `
.p-roles{display:flex;flex-direction:column;gap:10px}
.p-role{display:grid;grid-template-columns:minmax(0,0.8fr) repeat(3,minmax(0,1fr));gap:8px;align-items:end}
.p-role-name{display:flex;align-items:center;gap:6px;min-height:30px;font-size:13px;font-weight:600}
.p-role-source{grid-column:1/-1;margin-top:-4px}
.p-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.sd-field input:disabled{opacity:.5;cursor:not-allowed}
@media (max-width:599px){.p-role{grid-template-columns:minmax(0,1fr)}}
`;

export type MountedPipelines = {
  /** Asks the worker again and draws, keeping unsaved changes: the page came into sight, or a file changed. */
  reload(): void;
};

type Loaded = Extract<PipelinesSetups, { kind: "pipelines" }>;
type Usable = Extract<EditablePipeline, { kind: "usable" }>;

type Note =
  | { kind: "saved"; files: string[] }
  | { kind: "failed"; cause: string }
  | null;

/** Mounts the page "Pipelines" into `root`. */
export function mountPipelines(
  root: HTMLElement,
  project: ProjectRequest,
): MountedPipelines {
  const s = texts.pipelines;
  const operator = operatorActions(root, project);
  const content = el("div", "a-content");
  root.replaceChildren(
    el(
      "div",
      "a-page",
      el(
        "div",
        "a-head",
        el("span", "a-name", s.title),
        operator.action("create-pipeline", "+", texts.settings.createPipeline),
      ),
      operator.feedback,
      content,
    ),
  );
  let loaded: Loaded | null = null;
  let chosen: string | null = null;
  /** The setups the user changed, by pipeline, until saved or discarded. */
  const drafts = new Map<string, SetupsDraft>();
  let saving = false;
  let note: Note = null;

  async function reload(): Promise<void> {
    if (loaded === null) content.replaceChildren(loadingNote(s.loading));
    let answer: PipelinesSetups;
    try {
      answer = (await frame.plugin.request(
        pipelineRequests.pipelinesSetups,
        project,
      )) as PipelinesSetups;
    } catch (error) {
      content.replaceChildren(failureNote(s.errorTitle, messageOf(error)));
      return;
    }
    if (answer.kind === "error") {
      content.replaceChildren(failureNote(s.errorTitle, answer.cause));
      return;
    }
    if (answer.kind === "no-workspace") {
      const { cause, next } = workspaceMessage(answer.problem);
      content.replaceChildren(failureNote(s.errorTitle, `${cause} ${next}`));
      return;
    }
    loaded = answer;
    if (!answer.pipelines.some((pipeline) => pipeline.name === chosen))
      chosen = answer.pipelines[0]?.name ?? null;
    draw();
  }

  function draw(): void {
    if (loaded === null) return;
    const pipeline = loaded.pipelines.find((p) => p.name === chosen);
    if (pipeline === undefined)
      throw new Error(
        "pipelines page: pipelines.setups answered no pipeline, though a project without one answers an error; a bug in src/host/plugin-worker/pipelines-handlers.ts, report it",
      );
    content.replaceChildren(
      el(
        "section",
        "a-card",
        el("div", "a-card-head", pipelineSelect(loaded.pipelines)),
        el("div", "a-card-body", ...pipelineBody(pipeline, loaded)),
      ),
    );
  }

  function pipelineSelect(pipelines: EditablePipeline[]): HTMLElement {
    const select = document.createElement("select");
    select.className = "a-select";
    select.setAttribute("aria-label", s.pipelineLabel);
    for (const { name } of pipelines) select.append(new Option(name, name));
    select.value = chosen ?? "";
    select.addEventListener("change", () => {
      chosen = select.value;
      note = null;
      draw();
    });
    return select;
  }

  function pipelineBody(
    pipeline: EditablePipeline,
    { agents, defaultAgent }: Loaded,
  ): HTMLElement[] {
    if (pipeline.kind === "unusable")
      return [failureNote(s.unusable, pipeline.cause)];
    const saved = draftOf(pipeline);
    const draft = drafts.get(pipeline.name) ?? saved;
    const offers = agents.kind === "agents" ? agents.agents : [];
    const change = (next: SetupsDraft) => {
      if (JSON.stringify(next) === JSON.stringify(saved))
        drafts.delete(pipeline.name);
      else drafts.set(pipeline.name, next);
      note = null;
      draw();
    };
    const coordinator = setupRow(
      texts.pipelines.coordinator,
      [],
      draft.coordinator,
      offers,
      defaultAgent,
      (setup) => change({ ...draft, coordinator: setup }),
    );
    const steps = pipeline.steps.map((step, index) =>
      setupRow(
        step.kind === "fix" ? s.fixStep(step.id) : step.id,
        stepSource(step),
        draft.steps[index] ?? step,
        offers,
        defaultAgent,
        (setup) =>
          change({
            ...draft,
            steps: draft.steps.map((old, at) => (at === index ? setup : old)),
          }),
      ),
    );
    return [
      el("span", "a-hint", s.pipelineFile(pipeline.pipelineFile)),
      ...agentsFault(agents),
      el("div", "p-roles", coordinator, ...steps),
      foot(pipeline, draft),
    ];
  }

  function foot(pipeline: Usable, draft: SetupsDraft): HTMLElement {
    const changed = drafts.has(pipeline.name);
    const loose = effortWithoutModel(pipeline, draft);
    const save = button(
      "a-btn",
      () => void saveSetups(pipeline, draft),
      saving ? s.saving : s.save,
    );
    save.disabled = saving || !changed || loose !== null;
    const reset = button(
      "a-btn secondary",
      () => {
        drafts.delete(pipeline.name);
        note = null;
        draw();
      },
      s.reset,
    );
    reset.disabled = saving || !changed;
    const parts: HTMLElement[] = [save, reset];
    if (loose !== null)
      parts.push(
        el(
          "span",
          "sd-why",
          s.effortWithoutModel(
            loose === "coordinator" ? s.coordinator : loose.step,
          ),
        ),
      );
    if (note?.kind === "saved") {
      const done = el("span", "a-hint", s.saved(note.files));
      done.setAttribute("role", "status");
      parts.push(done);
    }
    const failed =
      note?.kind === "failed" ? [failureNote(s.saveFailed, note.cause)] : [];
    return el("div", "sd-section", el("div", "p-foot", ...parts), ...failed);
  }

  async function saveSetups(
    pipeline: Usable,
    draft: SetupsDraft,
  ): Promise<void> {
    saving = true;
    note = null;
    draw();
    let answer: SetupsSaved;
    try {
      answer = (await frame.plugin.request(pipelineRequests.pipelinesSave, {
        ...project,
        ...saveRequestOf(pipeline, draft),
      })) as SetupsSaved;
    } catch (error) {
      answer = { kind: "refused", cause: messageOf(error) };
    }
    saving = false;
    if (answer.kind === "saved") {
      drafts.delete(pipeline.name);
      note = { kind: "saved", files: answer.files };
      await reload();
      return;
    }
    note = {
      kind: "failed",
      cause:
        answer.kind === "refused"
          ? answer.cause
          : Object.values(workspaceMessage(answer.problem)).join(" "),
    };
    draw();
  }

  void reload();
  return { reload: () => void reload() };
}

function agentsFault(agents: AgentOffers): HTMLElement[] {
  return agents.kind === "error"
    ? [el("span", "sd-why", `${texts.pipelines.agentsFailed}: ${agents.cause}`)]
    : [];
}

/** Where a step comes from, and the other pipelines a change of it reaches. */
function stepSource(step: StepSetup): string[] {
  const s = texts.pipelines;
  return [
    s.stepFile(step.stepFile),
    ...(step.sharedWith.length === 0 ? [] : [s.sharedWith(step.sharedWith)]),
  ];
}

/** The coordinator or a step: its name, the agent as a select, model and effort as comboboxes, and where it comes from. */
function setupRow(
  name: string,
  source: string[],
  setup: AgentSetup,
  offers: AgentOffer[],
  defaultAgent: string,
  change: (setup: AgentSetup) => void,
): HTMLElement {
  const s = texts.pipelines;
  const offer = offerOf(offers, setup, defaultAgent);
  const shownAgent = setup.agent ?? defaultAgent;
  const open = effortOpen(offer);
  return el(
    "div",
    "p-role",
    el("span", "p-role-name", agentLogo(shownAgent), el("span", "", name)),
    agentSelect(setup, offers, defaultAgent, (agent) =>
      change(withAgent(agent)),
    ),
    combo({
      label: s.modelLabel,
      value: setup.model ?? "",
      options: offer?.models ?? [],
      placeholder: s.agentDefault,
      commit: (value) => change({ ...setup, model: fieldValue(value) }),
    }),
    combo({
      label: s.effortLabel,
      value: open ? (setup.effort ?? "") : "",
      options: offer?.efforts ?? [],
      placeholder: s.agentDefault,
      closed: open ? null : s.noEffort(texts.agentName(shownAgent)),
      commit: (value) => change({ ...setup, effort: fieldValue(value) }),
    }),
    ...source.map((line) => el("span", "a-hint p-role-source", line)),
  );
}

function agentSelect(
  setup: AgentSetup,
  offers: AgentOffer[],
  defaultAgent: string,
  pick: (agent: string | null) => void,
): HTMLElement {
  const s = texts.pipelines;
  const select = document.createElement("select");
  select.className = "a-select";
  select.append(new Option(s.runnerDefault(texts.agentName(defaultAgent)), ""));
  for (const { agent } of offers)
    select.append(new Option(texts.agentName(agent), agent));
  if (setup.agent !== null && !offers.some((o) => o.agent === setup.agent))
    select.append(
      new Option(s.notInstalled(texts.agentName(setup.agent)), setup.agent),
    );
  select.value = setup.agent ?? "";
  select.addEventListener("change", () => pick(fieldValue(select.value)));
  return el("label", "sd-field", el("span", "", s.agentLabel), select);
}

function failureNote(title: string, message: string): HTMLElement {
  const note = el(
    "div",
    "a-result bad",
    el("strong", "", title),
    el("span", "a-error-text", message),
  );
  note.setAttribute("role", "alert");
  return note;
}
