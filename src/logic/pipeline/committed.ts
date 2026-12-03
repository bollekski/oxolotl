import { PipelineError } from "../pipeline.contract/index.ts";
import type { Work } from "../work.contract/index.ts";
import { asRefusal } from "./refusal.ts";

// A worktree starts from the last commit: it would miss a new item and carry an old text.
export async function requireCommitted(
  work: Work,
  ids: readonly string[],
  branch: string,
  owner: "run" | "session",
): Promise<void> {
  const locations = await asRefusal(work.uncommitted(ids));
  if (locations.length > 0) {
    throw new PipelineError(
      `Not committed: ${locations.join(", ")}. The ${owner}'s worktree starts from the last commit of ${branch}; commit these files, or start without a worktree.`,
    );
  }
}
