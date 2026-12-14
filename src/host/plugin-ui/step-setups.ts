// Agent, model and effort of a pipeline's steps and coordinator for one run, without DOM: what the
// user picked or typed over each one's own, the offers of its agent, and what the start sends. The dialogs "Start" and
// "Compose run" share it; test/plugin-ui/start-model.test.ts and compose-model.test.ts check it.
import type {
  SetupOverride,
  StepKind,
} from "../../logic/pipeline.contract/index.ts";
import type {
  AgentOffer,
  StepWorker,
  TypedSetup,
} from "../ui-facade.contract/index.ts";

export type { TypedSetup };

/**
 * The coordinator or a step with the agent, model and effort it runs with in this run. `models`
 * and `efforts` are what the runner offers for its agent; null efforts: the agent takes none.
 */
export type AgentRow = {
  id: string;
  agent: string;
  model: string;
  effort: string;
  models: string[];
  efforts: string[] | null;
  offer?: AgentOffer;
};

/** A step of the pipeline as an `AgentRow`. */
export type SetupRow = AgentRow & { kind: StepKind };

/** An explicit null offers no levels. Keep free text for agents with mixed capabilities. */
export function effortsFor(
  offer: Pick<AgentOffer, "efforts" | "effortsByModel">,
  model: string | null,
) {
  const byModel = offer.effortsByModel;
  const id = model?.trim();
  if (!byModel || !id || !Object.hasOwn(byModel, id)) return offer.efforts;
  return byModel[id] ?? [];
}

/**
 * The row of `own`, the coordinator or a step: the agent the user picked stands over its own, and
 * what the user typed over its own model and effort.
 */
export function agentRow(
  own: StepWorker,
  offers: AgentOffer[],
  typed: TypedSetup | undefined,
  picked: string | undefined,
): AgentRow {
  const agent = picked ?? own.agent;
  const offer = offers.find((candidate) => candidate.agent === agent);
  // Its own model and effort belong to its own agent; another one starts from its defaults.
  const kept = agent === own.agent ? own : { model: null, effort: null };
  const model = typed?.model ?? kept.model ?? "";
  return {
    id: own.id,
    agent,
    model,
    effort: typed?.effort ?? kept.effort ?? "",
    models: offer?.models ?? [],
    efforts: offer === undefined ? [] : effortsFor(offer, model),
    offer,
  };
}

/** The row of `step`: what the user typed stands over the step's own model and effort. */
export function setupRow(
  step: StepWorker & { kind: StepKind },
  offers: AgentOffer[],
  typed: TypedSetup | undefined,
  picked?: string,
): SetupRow {
  return { ...agentRow(step, offers, typed, picked), kind: step.kind };
}

/** The text of a field as a setup holds it: null for an empty field. */
export function fieldValue(typed: string): string | null {
  const value = typed.trim();
  return value === "" ? null : value;
}

/** The id of the first row with an effort but no model, which the runner refuses; null when none. */
export function effortWithoutModel(rows: AgentRow[]): string | null {
  return (
    rows.find(
      (row) =>
        fieldValue(row.effort) !== null && fieldValue(row.model) === null,
    )?.id ?? null
  );
}

/** The agent, model and effort of each row that differ from its step's own, by step id. */
export function changedSetups(
  own: StepWorker[],
  rows: AgentRow[],
): Record<string, SetupOverride> {
  return Object.fromEntries(
    rows.flatMap((row) => {
      const step = own.find((candidate) => candidate.id === row.id);
      if (step === undefined)
        throw new Error(
          `step-setups: row ${row.id} has no step among ${own.map((s) => s.id).join(", ")}; a bug in the dialog, report it`,
        );
      const setup = changedSetup(step, row);
      return setup === null ? [] : [[row.id, setup]];
    }),
  );
}

/** The agent, model and effort of `row` when any of them differs from `own`; null when none does. */
export function changedSetup(
  own: Omit<StepWorker, "id">,
  row: AgentRow,
): SetupOverride | null {
  const setup = {
    agent: row.agent,
    model: fieldValue(row.model),
    effort: fieldValue(row.effort),
  };
  return own.agent === setup.agent &&
    own.model === setup.model &&
    own.effort === setup.effort
    ? null
    : setup;
}
