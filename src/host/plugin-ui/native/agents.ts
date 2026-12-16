import { editorMarker } from "../../../cross-cutting/product.model/index.ts";
import {
  type CoachLaunch,
  type EvolutionAnswer,
  projectSettingsRequests,
} from "../../ui-facade.contract/index.ts";
import type { Texts } from "../texts/index.ts";

type Facade = { request(name: string, input: object): Promise<unknown> };
type Failure = Exclude<EvolutionAnswer, { kind: "evolution" }>;

function problem(answer: Failure, x: Texts): string {
  if (answer.kind === "error") return `${answer.cause} ${x.evolution.next}`;
  const p = answer.problem;
  switch (p.problem) {
    case "none-focused":
      return `${x.noFocusedWorkspace} ${x.noFocusedWorkspaceNext}`;
    case "not-listed":
      return `${x.unlistedWorkspace(p.path)} ${x.unlistedWorkspaceNext}`;
    case "ambiguous":
      return `${x.ambiguousWorkspace(p.count, p.name, p.branch)} ${x.ambiguousWorkspaceNext(editorMarker)}`;
  }
}

function failure(error: unknown): Failure {
  return {
    kind: "error",
    cause: error instanceof Error ? error.message : String(error),
  };
}

export async function readEvolution(facade: Facade): Promise<EvolutionAnswer> {
  try {
    return (await facade.request(projectSettingsRequests.evolution, {
      project: null,
    })) as EvolutionAnswer;
  } catch (error) {
    return failure(error);
  }
}

export function evolutionSection(answer: EvolutionAnswer, x: Texts) {
  if (answer.kind !== "evolution") {
    const message = problem(answer, x);
    return { summary: message, detail: message };
  }
  const { trigger, autonomy } = answer;
  const t = x.evolution;
  const when =
    trigger.kind === "threshold" ? t.threshold(trigger.items) : t[trigger.kind];
  return {
    summary: `${when} · ${t.autonomy(autonomy)}`,
    detail: t.level[autonomy],
  };
}

type CoachEntry = { action: "setup" | "coach" | null; detail: string };

/** A reopened menu reads again. Only the latest read can enable a launch. */
export class CoachEntryState {
  private revision = 0;
  private answer: EvolutionAnswer | null = null;
  starting = false;
  feedback: string | null = null;

  constructor(facade: Facade, texts: Texts) {
    this.facade = facade;
    this.x = texts;
  }
  private readonly facade: Facade;
  private readonly x: Texts;

  get entry(): CoachEntry {
    const t = this.x.evolution;
    if (this.starting) return { action: null, detail: t.starting };
    const state = this.answer;
    if (state === null) return { action: null, detail: t.loading };
    if (state.kind !== "evolution")
      return { action: null, detail: problem(state, this.x) };
    if (state.trigger.kind === "off")
      return { action: "setup", detail: t.setup };
    if (state.waiting !== null)
      return { action: null, detail: t.pending(state.waiting) };
    return { action: "coach", detail: "" };
  }

  async refresh() {
    const revision = ++this.revision;
    this.answer = null;
    if (this.starting) return;
    const answer = await readEvolution(this.facade);
    if (revision === this.revision) this.answer = answer;
  }

  async launch() {
    if (this.entry.action !== "coach") return;
    const t = this.x.evolution;
    this.starting = true;
    this.feedback = t.starting;
    let answer: CoachLaunch;
    try {
      answer = (await this.facade.request(projectSettingsRequests.coach, {
        project: null,
      })) as CoachLaunch;
    } catch (error) {
      answer = failure(error);
    }
    this.feedback =
      answer.kind === "launched"
        ? t.started
        : `${t.failed} ${problem(answer, this.x)}`;
    this.starting = false;
  }
}
