export const projectStages = [1, 2, 3, 4, 5, 6, 7] as const;
export type StageNumber = (typeof projectStages)[number];

/** The bundled skill of each stage, which a stage runs unless the project maps another one. */
export const stageSkills: Readonly<Record<StageNumber, string>> = {
  1: "stage-north-star",
  2: "stage-sizing",
  3: "stage-factory",
  4: "stage-architecture",
  5: "stage-stack",
  6: "stage-principles",
  7: "stage-rules",
};
