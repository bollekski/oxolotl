import type {
  PipelineSettings,
  StepSettings,
} from "../../data/project-settings.contract/index.ts";
import { defaultPipelineName } from "../pipeline.contract/index.ts";

// What init writes into a project that has no pipeline or step file of these names: build, then
// verify, with two fix rounds, merged by the user. From then on the files are the project's and
// oxolotl reads nothing else; no step names an agent, so the runner sets its default agent.

const noAgent = { agent: null, model: null, effort: null };

const context =
  "Item:\n{story}\n\nReferences:\n{refs}\n\nPrinciples:\n{principles}\n\nGates:\n{verify}";

// A failed build task would end the run before any verify could judge it, so the starter has the
// builder record what it has.
const unfinished =
  "When you cannot meet a criterion or finish a part of the work, commit what you have, record the build all the same and name what is missing in your report: a verify step judges it.";

const clarify =
  "Ask the user in this terminal for clarification if the item's text or the findings leave the expected behavior unclear and the repository does not clarify it, and wait for the answer before continuing the work or recording the build.";

export const starterSteps: Omit<StepSettings, "file">[] = [
  {
    id: "build",
    kind: "build",
    purpose: null,
    ...noAgent,
    brief: `Build the item until every gate passes. ${clarify} ${unfinished}\n\n${context}`,
  },
  {
    id: "verify",
    kind: "verify",
    purpose: "verify",
    ...noAgent,
    brief: `Check that the build does what the item asks for: every acceptance criterion of a story or bug, the text of a todo or debt. Review the code of the build against the principles and the rules of the project. Run every gate.\n\n${context}`,
  },
  {
    id: "fix",
    kind: "fix",
    purpose: null,
    ...noAgent,
    brief: `Fix every unmet criterion and every finding of the item until every gate passes. ${clarify} ${unfinished}\n\n${context}`,
  },
];

export const starterPipeline: Omit<PipelineSettings, "file"> = {
  name: defaultPipelineName,
  coordinator: noAgent,
  steps: [
    { step: "build", deps: [] },
    { step: "verify", deps: ["build"] },
  ],
  fix: { step: "fix", rounds: 2 },
  merge: "human",
};
