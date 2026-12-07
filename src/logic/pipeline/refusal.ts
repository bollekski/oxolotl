import { RunCheckoutError } from "../../data/run-checkouts.contract/index.ts";
import { EvolutionError } from "../evolution.contract/index.ts";
import { PipelineError } from "../pipeline.contract/index.ts";
import { WorkError } from "../work.contract/index.ts";

/**
 * What the repository, the work store's history or evolution refuses is a refusal of the run: its reason and
 * next step reach the caller as ours.
 */
export async function asRefusal<T>(call: Promise<T>): Promise<T> {
  try {
    return await call;
  } catch (error) {
    if (
      error instanceof RunCheckoutError ||
      error instanceof WorkError ||
      error instanceof EvolutionError
    ) {
      throw new PipelineError(error.message, { cause: error });
    }
    throw error;
  }
}
