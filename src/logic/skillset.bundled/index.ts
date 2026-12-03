import { name } from "../../cross-cutting/product.model/index.ts";
import { type Skillset, stageSkills } from "../skillset.contract/index.ts";

export function createBundledSkillset(): Skillset {
  return {
    name,
    defaults: {
      "raw-epic": "shape",
      "raw-feature": "shape",
      cut: "shape",
      ...stageSkills,
    },
    files: {},
    installation: () => null,
  };
}
