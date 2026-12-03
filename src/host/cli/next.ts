import type { StageStatus } from "../../logic/stages.contract/index.ts";
import type { NextItem } from "../../logic/work.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// Output of `next`. The JSON is the versioned contract of docs/cli-json.md (ADR-0009).

const nextSchemaVersion = 2;

export function renderNextJson(
  items: NextItem[],
  stage: StageStatus | undefined,
): string {
  return `${JSON.stringify({ schemaVersion: nextSchemaVersion, stage, items }, null, 2)}\n`;
}

/** The next stage, when there is one, followed by the units of the frontier. */
export function renderNextList(
  items: NextItem[],
  stage: StageStatus | undefined,
  texts: Texts,
): string {
  const stageLine = stage === undefined ? "" : `${texts.nextStage(stage)}\n`;
  if (items.length === 0 && stage === undefined)
    return `${texts.frontierEmpty}\n`;
  const frontier = items
    .map(({ type, id, title, effectiveSkill }) => {
      const skill =
        effectiveSkill === undefined
          ? ""
          : ` [${effectiveSkill.name} (${effectiveSkill.source})]`;
      return `${type} ${id}: ${title}${skill}\n`;
    })
    .join("");
  return stageLine + frontier;
}
