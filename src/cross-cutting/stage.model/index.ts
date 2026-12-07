export const projectStages = [1, 2, 3, 4, 5, 6, 7] as const;
export type StageNumber = (typeof projectStages)[number];

/** The bundled skill every stage runs with its number, unless the project maps another one. */
export const bundledStageSkill = "stage";

/**
 * The bundled skill of each stage before `stage` replaced them. init drops a mapping that still
 * names one, since no project folder holds that skill any more.
 */
export const formerStageSkills: Readonly<Record<StageNumber, string>> = {
  1: "stage-north-star",
  2: "stage-sizing",
  3: "stage-factory",
  4: "stage-architecture",
  5: "stage-stack",
  6: "stage-principles",
  7: "stage-rules",
};
