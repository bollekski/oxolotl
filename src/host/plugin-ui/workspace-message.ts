// The words for a WorkspaceProblem, shared by every view that sends the worker a project.

import { editorMarker } from "../../cross-cutting/product.model/index.ts";
import type { WorkspaceProblem } from "../plugin-worker.contract/index.ts";
import { texts } from "./frame.ts";

/** What went wrong and the next step, in the editor's language. */
export function workspaceMessage(problem: WorkspaceProblem): {
  cause: string;
  next: string;
} {
  switch (problem.problem) {
    case "none-focused":
      return {
        cause: texts.noFocusedWorkspace,
        next: texts.noFocusedWorkspaceNext,
      };
    case "ambiguous":
      return {
        cause: texts.ambiguousWorkspace(
          problem.count,
          problem.name,
          problem.branch,
        ),
        next: texts.ambiguousWorkspaceNext(editorMarker),
      };
    case "not-listed":
      return {
        cause: texts.unlistedWorkspace(problem.path),
        next: texts.unlistedWorkspaceNext,
      };
  }
}
