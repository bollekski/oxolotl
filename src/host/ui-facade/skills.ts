import {
  parseProjectRequest,
  type SkillService,
  skillConfirmation,
  skillRequests,
} from "../ui-facade.contract/index.ts";
import type { UiContext } from "./context.ts";
import { handleInProject } from "./workspace.ts";

export function handleSkillRequests(ui: UiContext, skills: SkillService): void {
  const handle = handleInProject(ui);
  handle(skillRequests.list, parseProjectRequest, (dir) => skills.list(dir));
  handle(
    skillRequests.remove,
    (input) => ({
      ...parseProjectRequest(input),
      choice: skillConfirmation(input),
    }),
    (dir, { choice }) => skills.remove(dir, choice),
  );
}
