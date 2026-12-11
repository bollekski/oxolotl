import type {
  SkillConfirmation,
  SkillDecision,
  SkillPath,
} from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { texts } from "../frame.ts";

const t = texts.skillFiles;

export const SKILL_CONSENT_CSS = `
.skill-consent{box-sizing:border-box;width:min(560px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;border:1px solid var(--orca-border);border-radius:8px;background:var(--orca-card);color:var(--orca-foreground);padding:16px;overflow-wrap:anywhere}
.skill-consent::backdrop{background:var(--orca-background);opacity:.65}
.skill-consent h2{margin:0}
.skill-paths{list-style:none;padding:0;max-height:45vh;overflow:auto}
.skill-paths li{border-block-end:1px solid var(--orca-border);padding:6px 0}
.skill-paths p{margin:4px 0}
.skill-paths label{display:flex;align-items:center;gap:6px;min-height:24px}
.skill-path-kind{color:var(--orca-muted-foreground);margin-inline-end:8px}
.skill-consent-actions{display:flex;gap:8px;flex-wrap:wrap}
.skill-consent button:focus-visible,.skill-consent input:focus-visible{outline:2px solid var(--orca-ring)}
`;

type Cancelled = { kind: "cancelled" };

/** A repeated preview means the files changed while the first preview was open. */
export async function withSkillConsent<Result extends { kind: string }>(
  request: (choice?: SkillConfirmation) => Promise<Result | SkillDecision>,
): Promise<Exclude<Result, SkillDecision> | Cancelled> {
  let answer = await request();
  while (
    answer.kind === "skills-consent" ||
    answer.kind === "skills-conflict"
  ) {
    const choice = await askSkillConsent(answer as SkillDecision);
    if (choice === null) return { kind: "cancelled" };
    answer = await request(choice);
  }
  return answer as Exclude<Result, SkillDecision>;
}

function askSkillConsent(
  preview: SkillDecision,
): Promise<SkillConfirmation | null> {
  return new Promise((resolve) => {
    const opener = document.activeElement;
    const dialog = document.createElement("dialog");
    dialog.className = "skill-consent";
    const title = el(
      "h2",
      "",
      preview.kind === "skills-conflict"
        ? t.conflictTitle
        : t[`${preview.action}Title`],
    );
    title.id = "skill-consent-title";
    dialog.setAttribute("aria-labelledby", title.id);
    let choice: SkillConfirmation | null = null;
    dialog.addEventListener(
      "close",
      () => {
        dialog.remove();
        if (opener instanceof HTMLElement) opener.focus();
        resolve(choice);
      },
      { once: true },
    );
    const close = button(
      "a-btn sm",
      () => dialog.close(),
      preview.kind === "skills-conflict" ? t.close : t.cancel,
    );
    close.autofocus = true;
    dialog.append(title);
    if (preview.kind === "skills-conflict") {
      dialog.append(
        el("p", "", el("code", "", preview.path)),
        el("p", "", t.conflictNote),
        close,
      );
    } else {
      const decisions = new Map<string, HTMLInputElement>();
      const confirm = (skip: boolean) => {
        choice = {
          plan: preview.plan,
          overwrite: [...decisions]
            .filter(([, input]) => input.checked)
            .map(([path]) => path),
          skip,
        };
        dialog.close();
      };
      const primary =
        preview.action === "remove"
          ? t.removeConfirm
          : t[`${preview.action}Start`];
      const actions = el(
        "div",
        "skill-consent-actions",
        button("t-button t-button-main", () => confirm(false), primary),
        ...(preview.canSkip
          ? [button("a-btn sm", () => confirm(true), t.skipUpdate)]
          : []),
        close,
      );
      dialog.append(
        el("p", "", t[`${preview.action}Note`]),
        el(
          "ul",
          "skill-paths",
          ...preview.files.map((file) => pathRow(file, decisions)),
        ),
        actions,
      );
    }
    document.body.append(dialog);
    dialog.showModal();
  });
}

function pathRow(
  { path, kind, edited, worktree }: SkillPath,
  decisions: Map<string, HTMLInputElement>,
): HTMLElement {
  const row = el(
    "li",
    "",
    el("span", "skill-path-kind", t[kind]),
    ...(worktree ? [el("span", "skill-path-kind", t.worktree)] : []),
    el("code", "", path),
  );
  if (edited) {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    decisions.set(path, checkbox);
    row.append(
      el("p", "a-hint", t.edited),
      el(
        "label",
        "",
        checkbox,
        kind === "deleted" ? t.deleteEdited : t.overwrite,
      ),
    );
  }
  return row;
}
