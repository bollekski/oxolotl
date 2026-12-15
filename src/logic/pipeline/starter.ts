import type {
  PipelineSettings,
  StepSettings,
} from "../../data/project-settings.contract/index.ts";
import { defaultPipelineName } from "../pipeline.contract/index.ts";
import { starterBriefs } from "./brief-texts.ts";

// What init writes into a project that has no pipeline or step file of these names: build, then
// verify, with two fix rounds, merged by the user. From then on the files are the project's and
// oxolotl reads nothing else; no step names an agent, so the runner sets its default agent.

const noAgent = { agent: null, model: null, effort: null };

export const starterSteps: Omit<StepSettings, "file">[] = [
  {
    id: "build",
    kind: "build",
    purpose: null,
    ...noAgent,
    brief: starterBriefs.build,
  },
  {
    id: "verify",
    kind: "verify",
    purpose: "verify",
    ...noAgent,
    brief: starterBriefs.verify,
  },
  {
    id: "fix",
    kind: "fix",
    purpose: null,
    ...noAgent,
    brief: starterBriefs.fix,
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
