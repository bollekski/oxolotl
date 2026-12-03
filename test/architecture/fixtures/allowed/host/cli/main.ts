import type { readDocument } from "../../data/work-store.markdown/index.ts";
import type { PipelineStep } from "../../logic/pipeline/index.ts";

export type Root = { step: PipelineStep; read: typeof readDocument };
