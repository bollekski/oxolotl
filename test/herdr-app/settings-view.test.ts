import { describe, expect, it } from "vitest";
import { herdr } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  gateRows,
  groupSummaries,
  launchFailure,
  projectFacts,
  settingsGroups,
  settingsOf,
  stageRows,
} from "../../src/host/plugin-ui/native/settings.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import type { ProjectSettingsView } from "../../src/host/ui-facade.contract/index.ts";

// Story portable-views/130-native-forms: what the pane's view "settings" shows.

const en = textsFor("en", herdr);

const settings: ProjectSettingsView = {
  initialized: true,
  backend: "local",
  size: null,
  risk: null,
  stages: [
    {
      number: 1,
      reached: true,
      effectiveSkill: { name: "my-stage", source: "map" },
    },
    {
      number: 2,
      reached: false,
      effectiveSkill: { name: "oxo-stage", source: "bundled", stage: 2 },
    },
  ],
  gates: [
    {
      kind: "verify",
      label: "tests",
      command: "npm test",
      source: ".oxolotl/oxolotl.json",
    },
    {
      kind: "merge",
      pipeline: "default",
      mode: "human",
      source: ".oxolotl/pipelines/default.json",
    },
  ],
  skills: { review: "my-review" },
};

describe("native settings", () => {
  it("takes the settings of the answer and throws why there are none", () => {
    expect(settingsOf({ kind: "settings", settings })).toBe(settings);
    expect(() => settingsOf({ kind: "error", cause: "broken file" })).toThrow(
      "broken file",
    );
  });

  it("has no group Appearance: theme and language come from the app", () => {
    expect(settingsGroups).toEqual(["project", "stages", "gates", "skills"]);
  });

  it("names backend, size and risk, unset ones as unset", () => {
    expect(projectFacts(settings, en).map(([, value]) => value)).toEqual([
      en.settings.localBackend,
      en.settings.unset,
      en.settings.unset,
    ]);
  });

  it("sums up each group in its header", () => {
    expect(groupSummaries(settings, en)).toMatchObject({
      stages: en.settings.stageProgress(1, 2),
      gates: en.settings.gateSummary(
        en.settings.verifyCount(1),
        en.settings.mergeModes.human,
      ),
      skills: en.settings.skillCount(1),
    });
  });

  it("names the mapped skill as it is and the bundled one with its stage", () => {
    expect(stageRows(settings, en).map(({ skill }) => skill)).toEqual([
      "my-stage",
      "oxo-stage 2",
    ]);
  });

  it("shows a gate with its command or merge mode and its file", () => {
    expect(gateRows(settings, en)).toEqual([
      { label: "tests", value: "npm test", source: ".oxolotl/oxolotl.json" },
      {
        label: en.settings.merge("default"),
        value: en.settings.mergeModes.human,
        source: ".oxolotl/pipelines/default.json",
      },
    ]);
  });

  it("words why the operator did not start, with the next step", () => {
    expect(launchFailure({ kind: "launched", terminal: "t1" }, en)).toBeNull();
    expect(launchFailure({ kind: "error", cause: "No runner." }, en)).toBe(
      `No runner. ${en.settings.launchNext}`,
    );
    expect(launchFailure({ kind: "type-yourself", command: "/oxo" }, en)).toBe(
      en.settings.typeYourself("/oxo"),
    );
  });
});
