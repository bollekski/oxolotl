// The Pipelines section edits one pipeline at a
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
} from "../../ui-facade.contract/index.ts";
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
.p-role-name{display:flex;align-items:center;gap:6px;min-height:30px;font-size:1rem;font-weight:600}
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

/** The empty state: why there is no pipeline and what will appear; the caller offers the action. */
export function noPipelinesNotes(): HTMLElement[] {
  return [
    el("p", "a-note settings-empty", texts.settings.noPipelines),
    el("p", "a-note", texts.pipelines.emptyWhy),
  ];
}

/** Mounts the pipeline editor into the Settings section. */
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
      "a-head",
      operator.action("new-pipeline", texts.settings.createPipeline),
    ),
    operator.feedback,
    content,
  );
  let loaded: Loaded | null = null;
  let chosen: string | null = null;
  /** The setups the user changed, by pipeline, until saved or discarded. */
  const drafts = new Map<string, SetupsDraft>();
  let saving = false;
  let note: Note = null;
  let revision = 0;
  let readFailed = false;

  async function reload(): Promise<void> {
    const current = ++revision;
    if (loaded === null || readFailed)
      content.replaceChildren(loadingNote(s.loading));
    let answer: PipelinesSetups;
    try {
      answer = (await frame.plugin.request(
        pipelineRequests.pipelinesSetups,
        project,
      )) as PipelinesSetups;
    } catch (error) {
      answer = { kind: "error", cause: messageOf(error) };
    }
    if (current !== revision) return;
    if (answer.kind !== "pipelines") {
      readFailed = true;
      const cause =
        answer.kind === "error"
          ? answer.cause
          : Object.values(workspaceMessage(answer.problem)).join(" ");
      content.replaceChildren(
        failureNote(s.errorTitle, cause),
        el(
          "div",
          "",
          button("a-btn sm", () => void reload(), texts.settings.retry),
        ),
      );
      return;
    }
    if (
      !readFailed &&
      note?.kind !== "saved" &&
      JSON.stringify(loaded) === JSON.stringify(answer)
    )
      return;
    readFailed = false;
    loaded = answer;
    if (!answer.pipelines.some((pipeline) => pipeline.name === chosen))
      chosen = answer.pipelines[0]?.name ?? null;
    draw();
  }

  function draw(): void {
    if (loaded === null) return;
    if (loaded.pipelines.length === 0) {
      content.replaceChildren(...noPipelinesNotes());
      return;
    }
    const pipeline = loaded.pipelines.find((p) => p.name === chosen);
    if (pipeline === undefined)
      throw new Error(
        "pipelines page: the chosen pipeline is none of those pipelines.setups answered; a bug in src/host/plugin-ui/pipelines/page.ts, report it",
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
    const current = () => drafts.get(pipeline.name) ?? saved;
    const draft = current();
    const offers = agents.kind === "agents" ? agents.agents : [];
    const actions = foot(pipeline, current);
    const change = (next: SetupsDraft) => {
      if (JSON.stringify(next) === JSON.stringify(current())) return;
      if (JSON.stringify(next) === JSON.stringify(saved))
        drafts.delete(pipeline.name);
      else drafts.set(pipeline.name, next);
      note = null;
      actions.update();
    };
    const coordinator = setupRow(
      texts.pipelines.coordinator,
      [],
      draft.coordinator,
      offers,
      defaultAgent,
      (agent) => {
        change({ ...current(), coordinator: withAgent(agent) });
        draw();
      },
      (field) =>
        change({
          ...current(),
          coordinator: { ...current().coordinator, ...field },
        }),
    );
    const steps = pipeline.steps.map((step, index) => {
      const changeStep = (update: (setup: AgentSetup) => AgentSetup) =>
        change({
          ...current(),
          steps: current().steps.map((setup, at) =>
            at === index ? update(setup) : setup,
          ),
        });
      return setupRow(
        step.kind === "fix" ? s.fixStep(step.id) : step.id,
        stepSource(step),
        draft.steps[index] ?? step,
        offers,
        defaultAgent,
        (agent) => {
          changeStep(() => withAgent(agent));
          draw();
        },
        (field) => changeStep((setup) => ({ ...setup, ...field })),
      );
    });
    return [
      el("span", "a-hint", s.pipelineFile(pipeline.pipelineFile)),
      ...agentsFault(agents),
      el("div", "p-roles", coordinator, ...steps),
      actions.view,
    ];
  }

  function foot(pipeline: Usable, current: () => SetupsDraft) {
    const save = button(
      "a-btn",
      () => void saveSetups(pipeline, current()),
      saving ? s.saving : s.save,
    );
    const reset = button(
      "a-btn secondary",
      () => {
        drafts.delete(pipeline.name);
        note = null;
        draw();
      },
      s.reset,
    );
    const status = el("div", "sd-section");
    const view = el(
      "div",
      "sd-section",
      el("div", "p-foot", save, reset),
      status,
    );
    function update(): void {
      const changed = drafts.has(pipeline.name);
      const loose = effortWithoutModel(pipeline, current());
      save.disabled = saving || !changed || loose !== null;
      reset.disabled = saving || !changed;
      status.replaceChildren();
      if (loose !== null) {
        status.append(
          el(
            "span",
            "sd-why",
            s.effortWithoutModel(
              loose === "coordinator" ? s.coordinator : loose.step,
            ),
          ),
        );
      }
      if (note?.kind === "saved") {
        const done = el("span", "a-hint", s.saved(note.files));
        done.setAttribute("role", "status");
        status.append(done);
      }
      if (note?.kind === "failed")
        status.append(failureNote(s.saveFailed, note.cause));
    }
    update();
    return { view, update };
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
      if (drafts.get(pipeline.name) === draft) drafts.delete(pipeline.name);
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
    if (!readFailed) draw();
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
  changeAgent: (agent: string | null) => void,
  changeField: (setup: Partial<Pick<AgentSetup, "model" | "effort">>) => void,
): HTMLElement {
  const s = texts.pipelines;
  const offer = offerOf(offers, setup, defaultAgent);
  const shownAgent = setup.agent ?? defaultAgent;
  const open = effortOpen(offer);
  let model = setup.model;
  const changeModel = (value: string) => {
    model = fieldValue(value);
    changeField({ model });
  };
  return el(
    "div",
    "p-role",
    el("span", "p-role-name", agentLogo(shownAgent), el("span", "", name)),
    agentSelect(setup, offers, defaultAgent, changeAgent),
    combo({
      label: s.modelLabel,
      value: setup.model ?? "",
      options: offer?.models ?? [],
      placeholder: s.agentDefault,
      commit: changeModel,
      typed: changeModel,
    }),
    combo({
      label: s.effortLabel,
      value: open ? (setup.effort ?? "") : "",
      get options() {
        return (
          offerOf(offers, { ...setup, model }, defaultAgent)?.efforts ?? []
        );
      },
      placeholder: s.agentDefault,
      closed: open ? null : s.noEffort(texts.agentName(shownAgent)),
      commit: (value) => changeField({ effort: fieldValue(value) }),
      typed: (value) => changeField({ effort: fieldValue(value) }),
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
