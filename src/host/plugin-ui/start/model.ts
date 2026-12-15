// The dialog "Start" without DOM: what the user changed, the answers of the worker, and what
// dialog.ts draws from both: defaults, the steps with their model and effort, templates, the filled
// prompt, the start conditions, why the start is locked and what it sends.
// test/plugin-ui/start-model.test.ts checks it.
import type { RunRequest } from "../../../logic/pipeline.contract/index.ts";
import type { ItemStatus } from "../../../logic/work.contract/index.ts";
import type {
  AgentOffer,
  PipelineLine,
  RunsCheck,
  SessionLaunchRequest,
  StartChoice,
  StartMode,
  StartPipelines,
  StartSettings,
  StartTalk,
  StepLine,
  TalkReason,
} from "../../ui-facade.contract/index.ts";
import { findingText, obstacleText } from "../runs/compose-model.ts";
import {
  type AgentRow,
  agentRow,
  changedSetup,
  changedSetups,
  effortsFor,
  effortWithoutModel,
  fieldValue,
  type SetupRow,
  setupRow,
  type TypedSetup,
} from "../step-setups.ts";
import type { Texts } from "../texts/index.ts";

/**
 * The entry the dialog starts at; `built`: its build is there, so a run starts without the build
 * steps unless the user turns them on; `talk`: why the dialog offers only a talk with the user,
 * null for an entry that starts as a run or a session.
 */
export type StartTarget = {
  id: string;
  title: string;
  built: boolean;
  talk: TalkReason | null;
};

/** Why a start at the item is a talk with the user; null when an agent can work it. */
export function talkReasonOf({
  disposition,
  maturity,
}: Pick<ItemStatus, "disposition" | "maturity">): TalkReason | null {
  if (
    disposition === "ready-for-human" ||
    disposition === "needs-info" ||
    disposition === "needs-triage"
  )
    return disposition;
  return maturity === "raw" ? "raw" : null;
}

export type { TypedSetup };

/** The row id of the pipeline's coordinator among its steps; no step file is named so. */
export const COORDINATOR = "@coordinator";

/**
 * What the user changed in the open dialog. A null field follows the remembered choice, else the
 * default; a null `prompt` follows the template. `steps` holds, per step of the chosen pipeline,
 * whether the run takes it; `roles` and `setups` hold, per step and for `COORDINATOR`, the
 * agent picked and the model and effort typed. A step they do not name follows the default.
 */
export type StartDraft = {
  mode: StartMode | null;
  pipeline: string | null;
  steps: Record<string, boolean>;
  roles: Record<string, string>;
  setups: Record<string, TypedSetup>;
  worktree: boolean | null;
  agent: string | null;
  model: string | null;
  effort: string | null;
  template: string | null;
  prompt: string | null;
};

export const EMPTY_DRAFT: StartDraft = {
  mode: null,
  pipeline: null,
  steps: {},
  roles: {},
  setups: {},
  worktree: null,
  agent: null,
  model: null,
  effort: null,
  template: null,
  prompt: null,
};

/** Another agent: model and effort belonged to the old one and follow the new one's defaults. */
export function pickAgent(draft: StartDraft, agent: string): StartDraft {
  return { ...draft, agent, model: null, effort: null };
}

/** Another pipeline: the steps, agents and setups belonged to the old one. */
export function pickPipeline(draft: StartDraft, pipeline: string): StartDraft {
  return { ...draft, pipeline, steps: {}, roles: {}, setups: {} };
}

/**
 * Another agent for a step or `COORDINATOR` in this run: what was typed belonged to the old one, so
 * model and effort follow the new one's.
 */
export function pickRoleAgent(
  draft: StartDraft,
  role: string,
  agent: string,
): StartDraft {
  const { [role]: _typed, ...setups } = draft.setups;
  return { ...draft, roles: { ...draft.roles, [role]: agent }, setups };
}

/** A step turned on or off for the run. */
export function pickStep(
  draft: StartDraft,
  step: string,
  on: boolean,
): StartDraft {
  return { ...draft, steps: { ...draft.steps, [step]: on } };
}

/** Model and effort of a step or `COORDINATOR` typed for the run. */
export function typeSetup(
  draft: StartDraft,
  step: string,
  setup: TypedSetup,
): StartDraft {
  return { ...draft, setups: { ...draft.setups, [step]: setup } };
}

/** Another template: the prompt is filled from it anew, what was typed goes. */
export function pickTemplate(draft: StartDraft, template: string): StartDraft {
  return { ...draft, template, prompt: null };
}

type Answered<Answer> = Exclude<Answer, { kind: "no-workspace" }>;
type Failed = { kind: "error"; cause: string };

/** The worker's answers, each null until it came; a failed one leaves the others usable. */
export type StartLists = {
  pipelines: Answered<StartPipelines> | null;
  settings: Answered<StartSettings> | Failed | null;
};

/** A talk supplies both lists at once, with no pipelines or templates to choose. */
export function talkLists(answer: Answered<StartTalk> | Failed): StartLists {
  if (answer.kind === "error") return { pipelines: answer, settings: answer };
  return {
    pipelines: { kind: "pipelines", pipelines: [], agents: answer.agents },
    settings: {
      kind: "settings",
      defaults: answer.defaults,
      steps: { kind: "prompts", prompts: [] },
    },
  };
}

/** The answer of `runs.check` and the pipeline it answers for. */
export type ChecksAnswer = { pipeline: string; answer: Answered<RunsCheck> };

/** A template the dialog offers; `key` names it in the remembered choice. */
export type Template = { key: string; label: string; text: string };

/**
 * A step of the chosen pipeline as the dialog shows it. `on` whether the run takes it, null for
 * the fix step, which runs when a verify finds the entry unmet.
 */
export type StepRow = SetupRow & { on: boolean | null };

export type PipelineView =
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "error"; cause: string }
  | {
      kind: "ok";
      names: string[];
      chosen: PipelineLine;
      /** The installed agents, which the coordinator and each step can run as. */
      agents: string[];
      /** Null for a pipeline that cannot be used. */
      coordinator: AgentRow | null;
      /** Empty for a pipeline that cannot be used. */
      steps: StepRow[];
    };

type AgentsView =
  | { kind: "loading" }
  | { kind: "error"; cause: string }
  | { kind: "none" }
  | { kind: "ok"; agents: string[]; chosen: string; offer: AgentOffer };

type MissingCheck = { label: string; reason: string };

export type CheckView =
  | { kind: "none" }
  | { kind: "checking" }
  | { kind: "error"; cause: string }
  | { kind: "list"; missing: MissingCheck[]; met: number };

/** What "Start" sends: a run or a single session. */
export type StartCall =
  | { kind: "run"; request: RunRequest }
  | { kind: "session"; request: Omit<SessionLaunchRequest, "project"> };

export type StartView = {
  /** The modes to switch between; empty for a talk. */
  modes: StartMode[];
  mode: StartMode | "talk";
  pipeline: PipelineView;
  worktree: boolean;
  agents: AgentsView;
  efforts: string[] | null;
  model: string;
  effort: string;
  /** Why the settings give no defaults, in words; null while they do. */
  settingsFault: string | null;
  /** Why the steps give no templates; null while they do. */
  templatesFailure: string | null;
  templatesLoading: boolean;
  templates: Template[];
  template: string | null;
  prompt: string;
  checks: CheckView;
  /** The pipeline whose start conditions `runs.check` should answer now; null in single mode or before the pipelines. */
  checkFor: string | null;
  /** Why "Start" is locked; null when it starts. */
  lock: string | null;
  /** What "Start" sends; null while locked. */
  start: StartCall | null;
  /** What the editor remembers on a start. */
  choice: StartChoice;
};

export type StartInput = {
  target: StartTarget;
  draft: StartDraft;
  /** The choice of the last start in this project; null on the first. */
  last: StartChoice | null;
  lists: StartLists;
  checks: ChecksAnswer | null;
  /** Words a fault of the plugin's settings. */
  faultText(
    fault: Extract<
      Extract<StartSettings, { kind: "settings" }>["defaults"],
      { kind: "setting" }
    >["fault"],
  ): string;
};

export function startView(input: StartInput, texts: Texts): StartView {
  const { target, draft, last, lists } = input;
  const modes: StartMode[] = target.talk === null ? ["single", "pipeline"] : [];
  const mode: StartView["mode"] =
    target.talk === null ? (draft.mode ?? "pipeline") : "talk";
  const pipeline = pipelineView(
    lists.pipelines,
    draft.pipeline ?? last?.pipeline ?? null,
    target,
    draft,
  );
  const worktree = draft.worktree ?? last?.worktree ?? true;
  const session = sessionView(input, texts);
  const checkFor =
    mode === "pipeline" && pipeline.kind === "ok" ? pipeline.chosen.name : null;
  const builds =
    pipeline.kind === "ok" &&
    pipeline.steps.some((step) => step.on === true && step.kind === "build");
  const checks = checkView(input, checkFor, builds, texts);
  const lock =
    mode === "pipeline"
      ? pipelineLock(pipeline, checks, texts)
      : sessionLock(session, input, texts);
  const view = {
    modes,
    mode,
    pipeline,
    // What a talk settles belongs into the item, where the project sees it at once.
    worktree: mode !== "talk" && worktree,
    ...session,
    checks,
    checkFor,
    lock,
  };
  return {
    ...view,
    start: lock === null ? callOf(target, view) : null,
    choice: {
      pipeline:
        pipeline.kind === "ok"
          ? pipeline.chosen.name
          : (last?.pipeline ?? "default"),
      worktree,
      agent:
        session.agents.kind === "ok"
          ? session.agents.chosen
          : (last?.agent ?? null),
      model: session.model,
      effort: session.effort,
      template: session.template ?? last?.template ?? null,
    },
  };
}

/** The chosen pipeline: the one asked for, else `default`, else the first. */
function pipelineView(
  answer: StartLists["pipelines"],
  wanted: string | null,
  target: StartTarget,
  draft: StartDraft,
): PipelineView {
  if (answer === null) return { kind: "loading" };
  if (answer.kind === "error") return answer;
  const named = (name: string | null) =>
    answer.pipelines.find((pipeline) => pipeline.name === name);
  const chosen = named(wanted) ?? named("default") ?? answer.pipelines[0];
  if (chosen === undefined) return { kind: "empty" };
  const offers = answer.agents.kind === "agents" ? answer.agents.agents : [];
  return {
    kind: "ok",
    names: answer.pipelines.map((pipeline) => pipeline.name),
    chosen,
    agents: offers.map((offer) => offer.agent),
    coordinator:
      chosen.usable === null
        ? null
        : agentRow(
            { id: COORDINATOR, ...chosen.usable.coordinator },
            offers,
            draft.setups[COORDINATOR],
            draft.roles[COORDINATOR],
          ),
    steps: stepRows(chosen, offers, target, draft),
  };
}

/**
 * The steps of the pipeline, then its fix step. A built entry starts without the build steps, any
 * other with every step; what the user picked and typed stands over the step's own setup.
 */
function stepRows(
  { usable }: PipelineLine,
  offers: AgentOffer[],
  target: StartTarget,
  draft: StartDraft,
): StepRow[] {
  if (usable === null) return [];
  const row = (step: StepLine, on: boolean | null): StepRow => ({
    ...setupRow(step, offers, draft.setups[step.id], draft.roles[step.id]),
    on,
  });
  return [
    ...usable.steps.map((step) =>
      row(
        step,
        draft.steps[step.id] ?? !(target.built && step.kind === "build"),
      ),
    ),
    ...(usable.fix === null ? [] : [row(usable.fix, null)]),
  ];
}

type SessionPart = Pick<
  StartView,
  | "agents"
  | "efforts"
  | "model"
  | "effort"
  | "settingsFault"
  | "templatesFailure"
  | "templatesLoading"
  | "templates"
  | "template"
  | "prompt"
>;

function sessionView(input: StartInput, texts: Texts): SessionPart {
  const { draft, last, lists } = input;
  const settings = lists.settings?.kind === "settings" ? lists.settings : null;
  const defaults =
    settings?.defaults.kind === "defaults" ? settings.defaults : null;
  const agents = agentsView(lists.pipelines, [
    draft.agent,
    last?.agent,
    defaults?.agent,
  ]);
  const chosen = agents.kind === "ok" ? agents.chosen : null;
  const remembered = last !== null && last.agent === chosen ? last : null;
  const preset = chosen === null ? undefined : defaults?.byAgent[chosen];
  const model = draft.model ?? remembered?.model ?? preset?.model ?? "";
  const effort = draft.effort ?? remembered?.effort ?? preset?.effort ?? "";
  const fields = {
    agents,
    efforts: agents.kind === "ok" ? effortsFor(agents.offer, model) : [],
    model,
    effort,
    settingsFault: faultOf(input),
  };
  const { talk, id } = input.target;
  if (talk !== null) {
    const prompt =
      defaults === null
        ? ""
        : (defaults.talkPrompts[talk] ?? texts.start.talkPrompts[talk](id));
    return {
      ...fields,
      settingsFault:
        lists.settings?.kind === "error"
          ? lists.settings.cause
          : fields.settingsFault,
      templatesFailure: null,
      templatesLoading: false,
      templates: [],
      template: null,
      prompt: draft.prompt ?? prompt,
    };
  }
  const templates = templatesOf(settings, texts);
  const offered = (key: string | null | undefined) =>
    templates.find((template) => template.key === key);
  const template =
    offered(draft.template) ?? offered(last?.template) ?? templates[0];
  return {
    ...fields,
    templatesFailure: failureOf(lists.settings),
    templatesLoading: lists.settings === null,
    templates,
    template: template?.key ?? null,
    prompt: draft.prompt ?? template?.text ?? "",
  };
}

/** The chosen agent among the installed ones: the first wanted one that is installed, else the first. */
function agentsView(
  answer: StartLists["pipelines"],
  wanted: (string | null | undefined)[],
): AgentsView {
  if (answer === null) return { kind: "loading" };
  if (answer.kind === "error") return answer;
  if (answer.agents.kind === "error") return answer.agents;
  const offers = answer.agents.agents;
  const offer =
    wanted
      .map((agent) => offers.find((choice) => choice.agent === agent))
      .find((choice) => choice !== undefined) ?? offers[0];
  return offer === undefined
    ? { kind: "none" }
    : {
        kind: "ok",
        agents: offers.map((choice) => choice.agent),
        chosen: offer.agent,
        offer,
      };
}

/** The prompt of the setting first, then the brief of every pipeline step; each text once. */
function templatesOf(
  settings: Extract<StartSettings, { kind: "settings" }> | null,
  texts: Texts,
): Template[] {
  if (settings === null) return [];
  const t = texts.start;
  const { defaults, steps } = settings;
  const set =
    defaults.kind === "defaults" && defaults.prompt !== null
      ? [{ key: "setting", label: t.templateSetting, text: defaults.prompt }]
      : [];
  const briefs =
    steps.kind === "prompts"
      ? steps.prompts.map(({ pipeline, step, prompt }) => ({
          key: `${pipeline}/${step}`,
          label: t.templateStep(step, pipeline),
          text: prompt,
        }))
      : [];
  return [...set, ...briefs].filter(
    (template, index, all) =>
      all.findIndex((other) => other.text === template.text) === index,
  );
}

function faultOf({ lists, faultText }: StartInput): string | null {
  return lists.settings?.kind === "settings" &&
    lists.settings.defaults.kind === "setting"
    ? faultText(lists.settings.defaults.fault)
    : null;
}

function failureOf(settings: StartLists["settings"]): string | null {
  if (settings === null) return null;
  if (settings.kind === "error") return settings.cause;
  return settings.steps.kind === "error" ? settings.steps.cause : null;
}

/**
 * The start conditions of the run over the item along the pipeline; `builds`: the run takes a
 * build step, else it checks a build that must be there.
 */
function checkView(
  { checks, target }: StartInput,
  pipeline: string | null,
  builds: boolean,
  texts: Texts,
): CheckView {
  if (pipeline === null) return { kind: "none" };
  if (checks === null || checks.pipeline !== pipeline)
    return { kind: "checking" };
  const { answer } = checks;
  if (answer.kind === "error") return answer;
  const conditions = [
    ...pipelineConditions(pipeline, answer.pipeline, texts),
    ...answer.items.map(({ id, obstacle }) =>
      itemCondition(id, obstacle, { builds, built: target.built }, texts),
    ),
  ];
  const missing = conditions.filter((condition) => condition !== null);
  return { kind: "list", missing, met: conditions.length - missing.length };
}

/** One entry per condition of the pipeline: null when it is met. */
function pipelineConditions(
  name: string,
  checked: Extract<RunsCheck, { kind: "checks" }>["pipeline"],
  texts: Texts,
): (MissingCheck | null)[] {
  const c = texts.compose;
  const label = c.pipelineBroken(name);
  switch (checked.kind) {
    case "error":
      return [{ label, reason: checked.cause }];
    case "findings":
      return checked.findings.map((finding) => ({
        label: `${label} · ${finding.file}`,
        reason: findingText(finding, texts),
      }));
    case "ok":
      return [null];
  }
}

function itemCondition(
  id: string,
  obstacle: Extract<RunsCheck, { kind: "checks" }>["items"][number]["obstacle"],
  { builds, built }: { builds: boolean; built: boolean },
  texts: Texts,
): MissingCheck | null {
  if (obstacle === null) return builds ? null : notBuiltYet(id, texts);
  const label = texts.compose.cannotRun(id);
  if (obstacle.kind === "blocked")
    return { label, reason: texts.start.blocked(obstacle.by) };
  if (builds || obstacle.kind !== "delivery") {
    // The check reports completed todos as closed, including those still awaiting review.
    if (!builds && built && obstacle.kind === "closed") return null;
    return { label, reason: obstacleText(obstacle, texts) };
  }
  if (obstacle.delivery === "built") return null;
  return {
    label,
    reason: texts.start.notBuilt(texts.map.deliveries[obstacle.delivery]),
  };
}

/** An entry the start check lets through is open; without a build step it would have nothing to check. */
function notBuiltYet(id: string, texts: Texts): MissingCheck {
  return {
    label: texts.compose.cannotRun(id),
    reason: texts.start.notBuilt(texts.map.deliveries.open),
  };
}

function pipelineLock(
  pipeline: PipelineView,
  checks: CheckView,
  texts: Texts,
): string | null {
  const t = texts.start;
  if (pipeline.kind === "loading") return t.lockPipelinesLoading;
  if (pipeline.kind === "empty") return t.pipelinesEmpty;
  if (pipeline.kind === "error") return t.lockPipelinesFailed;
  const { steps } = pipeline;
  if (steps.length > 0 && !steps.some((step) => step.on === true))
    return t.lockNoStep;
  const loose = effortWithoutModel([
    ...(pipeline.coordinator === null ? [] : [pipeline.coordinator]),
    ...steps.filter((step) => step.on !== false),
  ]);
  if (loose !== null)
    return t.lockStepEffort(loose === COORDINATOR ? t.coordinator : loose);
  switch (checks.kind) {
    case "none":
    case "checking":
      return t.lockChecking;
    case "error":
      return t.lockChecksFailed;
    case "list":
      if (pipeline.chosen.usable === null && checks.missing.length === 0)
        return t.unusable;
      return checks.missing.length === 0
        ? null
        : t.lockMissing(checks.missing.length);
  }
}

function sessionLock(
  { agents, model, effort, prompt, settingsFault }: SessionPart,
  { target, lists }: StartInput,
  texts: Texts,
): string | null {
  const t = texts.start;
  if (agents.kind === "loading") return t.lockAgentsLoading;
  if (agents.kind === "error") return t.lockAgentsFailed;
  if (agents.kind === "none") return t.lockNoAgent;
  if (effort.trim() !== "" && model.trim() === "") return t.lockEffort;
  if (target.talk !== null) {
    if (lists.settings === null) return t.lockTalkLoading;
    if (settingsFault !== null) return t.settingsFailed;
  }
  if (lists.settings === null && prompt.trim() === "")
    return t.lockSettingsLoading;
  if (prompt.trim() === "") return t.lockPrompt;
  return null;
}

/** What "Start" sends; called only without a lock, which vouches for the pipeline or the agent. */
function callOf(
  { id }: StartTarget,
  view: Omit<StartView, "start" | "choice">,
): StartCall {
  const { mode, pipeline, agents, worktree } = view;
  if (mode !== "pipeline") {
    if (agents.kind !== "ok")
      throw new Error(
        "start model: a session without agent, which sessionLock should have locked",
      );
    return {
      kind: "session",
      request: {
        item: id,
        agent: agents.chosen,
        model: fieldValue(view.model),
        effort: fieldValue(view.effort),
        prompt: view.prompt.trim(),
        worktree,
      },
    };
  }
  if (pipeline.kind !== "ok")
    throw new Error(
      "start model: a run without pipelines, which pipelineLock should have locked",
    );
  return {
    kind: "run",
    request: {
      items: [id],
      pipeline: pipeline.chosen.name,
      worktree,
      parallel: false,
      max: null,
      only: Object.fromEntries(
        pipeline.steps
          .filter((step) => step.on === false)
          .map((step) => [step.id, []]),
      ),
      ...setupsOf(pipeline),
    },
  };
}

/** The setups of the steps the run takes and of its coordinator that differ from the pipeline's. */
function setupsOf({
  chosen: { usable },
  coordinator,
  steps,
}: Extract<PipelineView, { kind: "ok" }>): Pick<
  RunRequest,
  "setups" | "coordinator"
> {
  if (usable === null || coordinator === null)
    return { setups: {}, coordinator: null };
  return {
    setups: changedSetups(
      [...usable.steps, ...(usable.fix === null ? [] : [usable.fix])],
      steps.filter((step) => step.on !== false),
    ),
    coordinator: changedSetup(usable.coordinator, coordinator),
  };
}
