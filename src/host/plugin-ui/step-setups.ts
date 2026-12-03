// Model and effort of a pipeline's steps for one run, without DOM: what the user typed over each
// step's own, the offers of its agent, and what the start sends. The dialogs "Start" and
// "Compose run" share it; test/plugin-ui/start-model.test.ts and compose-model.test.ts check it.
import type {
  SetupOverride,
  StepKind,
} from "../../logic/pipeline.contract/index.ts";
import type {
  AgentOffer,
  StepWorker,
  TypedSetup,
} from "../plugin-worker.contract/index.ts";

export type { TypedSetup };

/**
 * A step with the model and effort it runs with in this run. `models` and `efforts` are what the
 * runner offers for the step's agent; null efforts: the agent takes none.
 */
export type SetupRow = {
  id: string;
  kind: StepKind;
  agent: string;
  model: string;
  effort: string;
  models: string[];
  efforts: string[] | null;
};

/** The row of `step`: what the user typed stands over the step's own model and effort. */
export function setupRow(
  step: StepWorker & { kind: StepKind },
  offers: AgentOffer[],
  typed: TypedSetup | undefined,
): SetupRow {
  const offer = offers.find((candidate) => candidate.agent === step.agent);
  return {
    id: step.id,
    kind: step.kind,
    agent: step.agent,
    model: typed?.model ?? step.model ?? "",
    effort: typed?.effort ?? step.effort ?? "",
    models: offer?.models ?? [],
    efforts: offer === undefined ? [] : offer.efforts,
  };
}

/** The text of a field as a setup holds it: null for an empty field. */
export function fieldValue(typed: string): string | null {
  const value = typed.trim();
  return value === "" ? null : value;
}

/** The id of the first row with an effort but no model, which the runner refuses; null when none. */
export function effortWithoutModel(rows: SetupRow[]): string | null {
  return (
    rows.find(
      (row) =>
        fieldValue(row.effort) !== null && fieldValue(row.model) === null,
    )?.id ?? null
  );
}

/** The model and effort of each row that differ from its step's own, by step id. */
export function changedSetups(
  own: StepWorker[],
  rows: SetupRow[],
): Record<string, SetupOverride> {
  return Object.fromEntries(
    rows.flatMap((row) => {
      const step = own.find((candidate) => candidate.id === row.id);
      if (step === undefined)
        throw new Error(
          `step-setups: row ${row.id} has no step among ${own.map((s) => s.id).join(", ")}; a bug in the dialog, report it`,
        );
      const setup = {
        model: fieldValue(row.model),
        effort: fieldValue(row.effort),
      };
      return step.model === setup.model && step.effort === setup.effort
        ? []
        : [[row.id, setup]];
    }),
  );
}
