import type {
  SkillMap,
  SkillPurpose,
} from "../../data/project-settings.contract/index.ts";
import type { WorkItemType } from "../../data/work-store.contract/index.ts";
import type { EffectiveSkill } from "../work.contract/index.ts";

export function effectiveSkillOf(
  item: { type: WorkItemType | "debt"; skill?: string },
  skills: SkillMap | undefined,
  alreadyCut = false,
): { effectiveSkill?: EffectiveSkill } {
  if (item.skill !== undefined) {
    return { effectiveSkill: { name: item.skill, source: "item" } };
  }
  const purpose = purposeOf(item.type, alreadyCut);
  const name = purpose === null ? undefined : skills?.[purpose];
  return name === undefined ? {} : { effectiveSkill: { name, source: "map" } };
}

function purposeOf(
  type: WorkItemType | "debt",
  alreadyCut: boolean,
): SkillPurpose | null {
  switch (type) {
    case "epic":
    case "feature":
      return alreadyCut ? null : `raw-${type}`;
    case "story":
    case "bug":
      return type;
    case "todo":
    case "debt":
      return null;
  }
}
