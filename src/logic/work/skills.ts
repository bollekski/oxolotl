import type {
  SkillMap,
  SkillPurpose,
} from "../../data/project-settings.contract/index.ts";
import type { WorkItemType } from "../../data/work-store.contract/index.ts";
import type { EffectiveSkill } from "../work.contract/index.ts";

/** The bundled skill that shapes a raw epic or feature unless the project maps another one. */
const shapingSkill = "oxo-shape";

export function effectiveSkillOf(
  item: { type: WorkItemType | "debt"; skill?: string },
  skills: SkillMap | undefined,
  alreadyCut = false,
): { effectiveSkill?: EffectiveSkill } {
  if (item.skill !== undefined) {
    return { effectiveSkill: { name: item.skill, source: "item" } };
  }
  const purpose = purposeOf(item.type, alreadyCut);
  if (purpose === null) return {};
  const name = skills?.[purpose];
  if (name !== undefined) return { effectiveSkill: { name, source: "map" } };
  return purpose === "raw-epic" || purpose === "raw-feature"
    ? { effectiveSkill: { name: shapingSkill, source: "bundled" } }
    : {};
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
