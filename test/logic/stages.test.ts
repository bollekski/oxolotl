import { expect, it } from "vitest";
import { createStages } from "../../src/logic/stages/index.ts";

function selection(stages: unknown, size?: string, risk?: string) {
  return createStages({
    settings: {
      stageSettings: async () => ({
        file: "settings.json",
        stages,
        size,
        risk,
        rules: [],
        stack: undefined,
        skills: {},
        principles: [],
        verify: [],
      }),
    },
    documents: {
      tags: async () => ({
        kinds: new Set<string>(),
        categories: new Set<string>(),
      }),
    },
  });
}

it.each([
  [[1, 7], "[1,7]"],
  [["2"], '["2"]'],
  [2, "2"],
  [null, "null"],
  [[1, 1], "[1,1]"],
])("reports invalid stages %j with their value", async (stages, value) => {
  expect(await selection(stages).check()).toEqual([
    {
      severity: "error",
      rule: "invalid-stages",
      id: "settings.json",
      file: "settings.json",
      value,
    },
  ]);
});

it.each([
  ["s", "low", true],
  ["xs", "medium", false],
  ["m", "low", false],
])(
  "completes stage 6 with just rule packages at size %s and risk %s: %s",
  async (size, risk, reached) => {
    expect(await selection([6], size, risk).status()).toMatchObject([
      { number: 6, reached },
    ]);
  },
);
