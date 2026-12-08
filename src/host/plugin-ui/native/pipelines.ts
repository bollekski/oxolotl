// What the pane's view "pipelines" takes from its HTML view (story portable-views/130-native-forms), bundled into
// the herdr app mod's bridge/pipelines.js: the view model of src/host/plugin-ui/pipelines/ and the form
// state that src/host/plugin-ui/pipelines/page.ts keeps in its closure, without DOM.
// test/herdr-app/pipelines-view.test.ts checks it.
import type {
  AgentOffer,
  AgentSetup,
  EditablePipeline,
  PipelinesSetups,
  SaveSetupsRequest,
  SetupsSaved,
} from "../../ui-facade.contract/index.ts";
import {
  draftOf,
  effortOpen,
  effortWithoutModel,
  offerOf,
  type SetupsDraft,
  saveRequestOf,
  withAgent,
} from "../pipelines/model.ts";
import type { Texts } from "../texts/index.ts";

export * from "../pipelines/model.ts";

export type LoadedPipelines = Extract<PipelinesSetups, { kind: "pipelines" }>;
type Usable = Extract<EditablePipeline, { kind: "usable" }>;

/** The coordinator, or a step by its index in the pipeline's steps. */
export type RoleKey = "coordinator" | number;

/** What the foot says after the last save: the files written, or why nothing was. */
export type SaveNote =
  | { kind: "saved"; files: string[] }
  | { kind: "failed"; cause: string }
  | null;

/** The coordinator or a step as the form shows it. */
export type RoleRow = {
  key: RoleKey;
  name: string;
  setup: AgentSetup;
  /** The agent it runs as: its own, else the default. */
  shownAgent: string;
  offer: AgentOffer | null;
  /** Whether its effort can be set: not for an agent whose model carries the level. */
  effortOpen: boolean;
  /** Where it comes from and which other pipelines a change reaches. */
  source: string[];
};

/** An option of a select: the value it sets and its label. */
export type Option = { value: string; label: string };

/** The answer of `pipelines.setups` as data, or an Error naming why there is none. */
export function pipelinesOf(answer: PipelinesSetups): LoadedPipelines {
  switch (answer.kind) {
    case "pipelines":
      return answer;
    case "error":
      throw new Error(answer.cause);
    case "no-workspace":
      throw new Error(
        `pipelines.setups found no project: ${JSON.stringify(answer.problem)}`,
      );
  }
}

/**
 * The pipelines form: the pipeline chosen, the setups changed per pipeline until saved or
 * discarded, and the outcome of the last save, as src/host/plugin-ui/pipelines/page.ts keeps them.
 */
export class PipelinesForm {
  loaded: LoadedPipelines | null = null;
  chosen: string | null = null;
  readonly drafts = new Map<string, SetupsDraft>();
  note: SaveNote = null;
  saving = false;

  /** Takes a new answer; false when it is the one already shown. */
  take(answer: LoadedPipelines): boolean {
    if (JSON.stringify(this.loaded) === JSON.stringify(answer)) return false;
    this.loaded = answer;
    if (!answer.pipelines.some((pipeline) => pipeline.name === this.chosen))
      this.chosen = answer.pipelines[0]?.name ?? null;
    return true;
  }

  /** The chosen pipeline; null while none is loaded or the project has none. */
  pipeline(): EditablePipeline | null {
    return (
      this.loaded?.pipelines.find(({ name }) => name === this.chosen) ?? null
    );
  }

  choose(name: string): void {
    this.chosen = name;
    this.note = null;
  }

  /** The setups as the user changed them, else as saved. */
  draft(pipeline: Usable): SetupsDraft {
    return this.drafts.get(pipeline.name) ?? draftOf(pipeline);
  }

  /** The coordinator, then each step, with what the user changed. */
  rows(pipeline: Usable, texts: Texts): RoleRow[] {
    const s = texts.pipelines;
    const draft = this.draft(pipeline);
    const row = (
      key: RoleKey,
      name: string,
      setup: AgentSetup,
      source: string[],
    ): RoleRow => {
      const offer = offerOf(this.offers(), setup, this.defaultAgent());
      return {
        key,
        name,
        setup,
        shownAgent: setup.agent ?? this.defaultAgent(),
        offer,
        effortOpen: effortOpen(offer),
        source,
      };
    };
    return [
      row("coordinator", s.coordinator, draft.coordinator, []),
      ...pipeline.steps.map((step, index) =>
        row(
          index,
          step.kind === "fix" ? s.fixStep(step.id) : step.id,
          draft.steps[index] ?? step,
          [
            s.stepFile(step.stepFile),
            ...(step.sharedWith.length === 0
              ? []
              : [s.sharedWith(step.sharedWith)]),
          ],
        ),
      ),
    ];
  }

  /** The agents a role can run as: the default, each installed one, and its own when not installed. */
  agentOptions(setup: AgentSetup, texts: Texts): Option[] {
    const s = texts.pipelines;
    const offers = this.offers();
    const own =
      setup.agent !== null && !offers.some(({ agent }) => agent === setup.agent)
        ? [
            {
              value: setup.agent,
              label: s.notInstalled(texts.agentName(setup.agent)),
            },
          ]
        : [];
    return [
      {
        value: "",
        label: s.runnerDefault(texts.agentName(this.defaultAgent())),
      },
      ...offers.map(({ agent }) => ({
        value: agent,
        label: texts.agentName(agent),
      })),
      ...own,
    ];
  }

  /** Another agent for a role: its model and effort belonged to the old one. */
  pickAgent(pipeline: Usable, key: RoleKey, agent: string | null): void {
    this.change(pipeline, key, () => withAgent(agent));
  }

  /** A model or effort typed for a role; an empty field leaves it to the agent. */
  type(
    pipeline: Usable,
    key: RoleKey,
    field: "model" | "effort",
    value: string,
  ): void {
    const trimmed = value.trim();
    this.change(pipeline, key, (setup) => ({
      ...setup,
      [field]: trimmed === "" ? null : trimmed,
    }));
  }

  reset(pipeline: Usable): void {
    this.drafts.delete(pipeline.name);
    this.note = null;
  }

  changed(pipeline: Usable): boolean {
    return this.drafts.has(pipeline.name);
  }

  /** Why the draft cannot be saved, in words; null when it can. */
  lock(pipeline: Usable, texts: Texts): string | null {
    const loose = effortWithoutModel(pipeline, this.draft(pipeline));
    if (loose === null) return null;
    const s = texts.pipelines;
    return s.effortWithoutModel(
      loose === "coordinator" ? s.coordinator : loose.step,
    );
  }

  canSave(pipeline: Usable, texts: Texts): boolean {
    return (
      !this.saving &&
      this.changed(pipeline) &&
      this.lock(pipeline, texts) === null
    );
  }

  /** Marks the save as running and gives what `pipelines.save` gets, without the project. */
  startSave(pipeline: Usable): {
    draft: SetupsDraft;
    request: Omit<SaveSetupsRequest, "project">;
  } {
    const draft = this.draft(pipeline);
    this.saving = true;
    this.note = null;
    return { draft, request: saveRequestOf(pipeline, draft) };
  }

  /** The answer of `pipelines.save` for `draft`; a changed draft since then stays. */
  settleSave(pipeline: Usable, draft: SetupsDraft, answer: SetupsSaved): void {
    this.saving = false;
    switch (answer.kind) {
      case "saved":
        if (this.drafts.get(pipeline.name) === draft)
          this.drafts.delete(pipeline.name);
        this.note = { kind: "saved", files: answer.files };
        return;
      case "refused":
        this.note = { kind: "failed", cause: answer.cause };
        return;
      case "no-workspace":
        this.note = {
          kind: "failed",
          cause: `pipelines.save found no project: ${JSON.stringify(answer.problem)}`,
        };
        return;
    }
  }

  /** A save the facade did not answer. */
  failSave(cause: string): void {
    this.saving = false;
    this.note = { kind: "failed", cause };
  }

  private change(
    pipeline: Usable,
    key: RoleKey,
    update: (setup: AgentSetup) => AgentSetup,
  ): void {
    const current = this.draft(pipeline);
    const next: SetupsDraft =
      key === "coordinator"
        ? { ...current, coordinator: update(current.coordinator) }
        : {
            ...current,
            steps: current.steps.map((setup, at) =>
              at === key ? update(setup) : setup,
            ),
          };
    if (JSON.stringify(next) === JSON.stringify(current)) return;
    if (JSON.stringify(next) === JSON.stringify(draftOf(pipeline)))
      this.drafts.delete(pipeline.name);
    else this.drafts.set(pipeline.name, next);
    this.note = null;
  }

  private offers(): AgentOffer[] {
    const agents = this.loaded?.agents;
    return agents?.kind === "agents" ? agents.agents : [];
  }

  private defaultAgent(): string {
    if (this.loaded === null)
      throw new Error(
        "PipelinesForm: asked for the default agent before pipelines.setups answered; a bug in src/host/herdr-app/mod/views/pipelines.js, report it",
      );
    return this.loaded.defaultAgent;
  }
}
