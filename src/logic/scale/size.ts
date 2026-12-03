import { projectStages } from "../../cross-cutting/stage.model/index.ts";
import type { StoredWorkItem } from "../../data/work-store.contract/index.ts";
import type {
  Factory,
  Growth,
  Risk,
  ScaleStatus,
  Size,
} from "../scale.contract/index.ts";

// The size table of the feature spec of the size scale, "Größe", and the single source of the
// stages a size proposes; skills/stage-sizing/size-scale.md explains the sizes.
// A guide value is the most epics or features a project of the size has; null sets no bound.

type SizeRow = {
  epics: number | null;
  features: number | null;
  stages: readonly number[];
  factory: Factory;
};

const table: Readonly<Record<Size, SizeRow>> = {
  xs: { epics: 0, features: 3, stages: [1, 2, 3, 7], factory: "no" },
  s: {
    epics: 1,
    features: 8,
    stages: [1, 2, 3, 4, 5, 7],
    factory: "user-decides",
  },
  m: { epics: 5, features: null, stages: projectStages, factory: "yes" },
  l: { epics: 15, features: null, stages: projectStages, factory: "yes" },
  xl: { epics: 40, features: null, stages: projectStages, factory: "yes" },
  xxl: { epics: null, features: null, stages: projectStages, factory: "yes" },
};

// A small project whose defects cost something still needs principles and gates (stage 6).
const principlesStage = 6;

export function proposalsOf(
  size: Size | null,
  risk: Risk | null,
): Pick<ScaleStatus, "proposedStages" | "factory"> {
  if (size === null) return { proposedStages: null, factory: null };
  const { stages, factory } = table[size];
  const risky = risk === "medium" || risk === "high";
  const proposed = new Set(risky ? [...stages, principlesStage] : stages);
  return { proposedStages: [...proposed].sort((a, b) => a - b), factory };
}

/** The counts against the guide values when one of them is exceeded, else null. */
export function growthOf(size: Size, items: StoredWorkItem[]): Growth | null {
  const row = table[size];
  const count = (type: string) =>
    items.filter((item) => item.type === type).length;
  const growth: Growth = {
    size,
    epics: { count: count("epic"), limit: row.epics },
    features: { count: count("feature"), limit: row.features },
  };
  const exceeds = ({ count, limit }: Growth["epics"]) =>
    limit !== null && count > limit;
  return exceeds(growth.epics) || exceeds(growth.features) ? growth : null;
}
