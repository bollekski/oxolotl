import {
  type InstalledSkillsAnswer,
  type ProjectRequest,
  type RemoveSkillsAnswer,
  skillRequests,
} from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { frame, messageOf, texts } from "../frame.ts";
import { withSkillConsent } from "./skill-consent.ts";

const t = texts.skillFiles;

export function projectSkillActions(
  project: ProjectRequest,
  changed: (installed: boolean) => void,
) {
  const panel = el("div", "settings-skill-files");
  const content = el("div", "");
  const feedback = el("p", "a-hint");
  feedback.setAttribute("role", "status");
  panel.append(content, feedback);
  let revision = 0;

  async function reload() {
    const current = ++revision;
    try {
      const answer = (await frame.plugin.request(
        skillRequests.list,
        project,
      )) as InstalledSkillsAnswer;
      if (current !== revision) return;
      if (answer.kind === "error") throw new Error(answer.cause);
      const installed = answer.paths.length > 0;
      changed(installed);
      const control = button("a-btn sm", () => void remove(control), t.remove);
      content.replaceChildren(
        installed
          ? el(
              "div",
              "",
              el("h3", "", t.installedHead),
              el(
                "ul",
                "skill-paths",
                ...answer.paths.map((path) =>
                  el("li", "", el("code", "", path)),
                ),
              ),
              control,
            )
          : el("p", "a-hint", t.missingNote),
      );
    } catch (error) {
      if (current === revision)
        content.replaceChildren(
          el("p", "a-hint", `${t.loadFailed} ${messageOf(error)}`),
        );
    }
  }

  async function remove(control: HTMLButtonElement) {
    control.disabled = true;
    feedback.textContent = "";
    try {
      const result = await withSkillConsent(
        async (skillConfirmation) =>
          (await frame.plugin.request(skillRequests.remove, {
            ...project,
            ...(skillConfirmation === undefined ? {} : { skillConfirmation }),
          })) as RemoveSkillsAnswer,
      );
      if (result.kind === "error") feedback.textContent = result.cause;
      if (result.kind === "removed") {
        feedback.textContent = t.removed;
        await reload();
      }
    } catch (error) {
      feedback.textContent = messageOf(error);
    } finally {
      control.disabled = false;
      if (control.isConnected) control.focus();
    }
  }

  return { panel, reload };
}
