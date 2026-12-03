import type { Pipeline } from "../pipeline.contract/index.ts";
import type { Task } from "../runner.contract/index.ts";
import type { Story } from "../work.contract/index.ts";

export type PipelineStep = { pipeline: Pipeline; story: Story; task: Task };
