// What the page "Pipelines" decides: which agent the coordinator or a step offers models and
// efforts of, whether its effort is open, what the user changed, and whether it can be saved.
// test/plugin-ui/pipelines-model.test.ts checks it.
import type {
  AgentOffer,
  AgentSetup,
  EditablePipeline,
  SaveSetupsRequest,
} from "../../ui-facade.contract/index.ts";

import { effortsFor } from "../step-setups.ts";

type Usable = Extract<EditablePipeline, { kind: "usable" }>;

/** Who works the pipeline as the page edits it: the coordinator, and each step in the pipeline's order. */
export type SetupsDraft = { coordinator: AgentSetup; steps: AgentSetup[] };

/** Another agent: the old one's model and effort do not fit it. */
export function withAgent(agent: string | null): AgentSetup {
  return { agent, model: null, effort: null };
}

/** The offer for the agent the setup runs as, its own or the default; null for an agent not installed. */
export function offerOf(
  offers: AgentOffer[],
  setup: AgentSetup,
  defaultAgent: string,
): AgentOffer | null {
  const agent = setup.agent ?? defaultAgent;
  const offer = offers.find((offer) => offer.agent === agent);
  if (!offer) return null;
  return { ...offer, efforts: effortsFor(offer, setup.model) };
}

/** Whether the effort can be set: not for an agent whose model carries the level. */
export function effortOpen(offer: AgentOffer | null): boolean {
  return offer === null || offer.efforts !== null;
}

const setupOf = ({ agent, model, effort }: AgentSetup): AgentSetup => ({
  agent,
  model,
  effort,
});

/** The draft of a pipeline as saved. */
export function draftOf(pipeline: Usable): SetupsDraft {
  return {
    coordinator: setupOf(pipeline.coordinator),
    steps: pipeline.steps.map(setupOf),
  };
}

/**
 * The first setup with an effort but no model, which the runner refuses: `coordinator`, the id of
 * a step, or null when none.
 */
export function effortWithoutModel(
  pipeline: Usable,
  draft: SetupsDraft,
): "coordinator" | { step: string } | null {
  const loose = (setup: AgentSetup) =>
    setup.effort !== null && setup.model === null;
  if (loose(draft.coordinator)) return "coordinator";
  const index = draft.steps.findIndex(loose);
  const step = pipeline.steps[index];
  return step === undefined ? null : { step: step.id };
}

/** What `pipelines.save` gets for the draft, without the project. */
export function saveRequestOf(
  pipeline: Usable,
  draft: SetupsDraft,
): Omit<SaveSetupsRequest, "project"> {
  return {
    pipeline: pipeline.name,
    coordinator: draft.coordinator,
    steps: Object.fromEntries(
      pipeline.steps.map((step, index) => {
        const setup = draft.steps[index];
        if (setup === undefined)
          throw new Error(
            `pipelines model: the draft of ${pipeline.name} lacks step ${step.id}; a bug in src/host/plugin-ui/pipelines/page.ts, report it`,
          );
        return [step.id, setup];
      }),
    ),
  };
}
