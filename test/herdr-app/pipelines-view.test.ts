import { describe, expect, it } from "vitest";
import { herdr } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  type LoadedPipelines,
  PipelinesForm,
  pipelinesOf,
} from "../../src/host/plugin-ui/native/pipelines.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import type { EditablePipeline } from "../../src/host/ui-facade.contract/index.ts";

// Story portable-views/130-native-forms: the form of the pane's view "pipelines" and its save.

const en = textsFor("en", herdr);

const none = { agent: null, model: null, effort: null };

const usable: Extract<EditablePipeline, { kind: "usable" }> = {
  kind: "usable",
  name: "default",
  pipelineFile: ".oxolotl/pipelines/default.json",
  coordinator: none,
  steps: [
    {
      ...none,
      id: "build",
      kind: "build",
      stepFile: ".oxolotl/steps/build.md",
      sharedWith: ["quick"],
    },
  ],
};

const loaded: LoadedPipelines = {
  kind: "pipelines",
  pipelines: [usable],
  agents: {
    kind: "agents",
    agents: [
      { agent: "alpha", models: ["small"], efforts: ["low"] },
      { agent: "beta", models: [], efforts: null },
    ],
  },
  defaultAgent: "alpha",
};

function form() {
  const made = new PipelinesForm();
  made.take(loaded);
  return made;
}

describe("native pipelines", () => {
  it("takes the pipelines of the answer and throws why there are none", () => {
    expect(pipelinesOf(loaded)).toBe(loaded);
    expect(() => pipelinesOf({ kind: "error", cause: "bad file" })).toThrow(
      "bad file",
    );
  });

  it("chooses the first pipeline and says when an answer changed nothing", () => {
    const made = form();
    expect(made.pipeline()?.name).toBe("default");
    expect(made.take(structuredClone(loaded))).toBe(false);
    expect(made.take({ ...loaded, pipelines: [] })).toBe(true);
    expect(made.pipeline()).toBeNull();
  });

  it("shows the coordinator, then each step with its file and who shares it", () => {
    const rows = form().rows(usable, en);
    expect(rows.map(({ name }) => name)).toEqual([
      en.pipelines.coordinator,
      "build",
    ]);
    expect(rows[1]?.shownAgent).toBe("alpha");
    expect(rows[1]?.source[0]).toBe(
      en.pipelines.stepFile(".oxolotl/steps/build.md"),
    );
    expect(rows[1]?.source).toHaveLength(2);
  });

  it("offers the default, each installed agent and a missing one of the role", () => {
    const options = form().agentOptions({ ...none, agent: "gone" }, en);
    expect(options.map(({ value }) => value)).toEqual([
      "",
      "alpha",
      "beta",
      "gone",
    ]);
  });

  it("locks the effort of an agent that takes none", () => {
    const made = form();
    made.pickAgent(usable, 0, "beta");
    expect(made.rows(usable, en)[1]?.effortOpen).toBe(false);
  });

  it("can save a change, and nothing without one", () => {
    const made = form();
    expect(made.canSave(usable, en)).toBe(false);
    made.type(usable, 0, "model", " small ");
    expect(made.canSave(usable, en)).toBe(true);
    made.type(usable, 0, "model", "");
    expect(made.changed(usable)).toBe(false);
  });

  it("locks the save of an effort without a model", () => {
    const made = form();
    made.type(usable, "coordinator", "effort", "low");
    expect(made.lock(usable, en)).toBe(
      en.pipelines.effortWithoutModel(en.pipelines.coordinator),
    );
    expect(made.canSave(usable, en)).toBe(false);
  });

  it("sends each step by id and drops the draft once saved", () => {
    const made = form();
    made.type(usable, 0, "model", "small");
    const { draft, request } = made.startSave(usable);
    expect(request).toEqual({
      pipeline: "default",
      coordinator: none,
      steps: { build: { ...none, model: "small" } },
    });
    expect(made.canSave(usable, en)).toBe(false);
    made.settleSave(usable, draft, {
      kind: "saved",
      files: [".oxolotl/steps/build.md"],
    });
    expect(made.changed(usable)).toBe(false);
    expect(made.note).toEqual({
      kind: "saved",
      files: [".oxolotl/steps/build.md"],
    });
  });

  // Bug portable-views/bugs/herdr-pipeline-model-field-twice: the combobox hands a pick and typed
  // text alike to `type`; "agent's default" picks the empty value.
  it("saves a picked offer and typed text as the field shows them, and the default as none", () => {
    const made = form();
    made.type(usable, 0, "model", "small");
    made.type(usable, "coordinator", "model", " my-model ");
    made.type(usable, "coordinator", "effort", "high");
    expect(made.startSave(usable).request).toEqual({
      pipeline: "default",
      coordinator: { agent: null, model: "my-model", effort: "high" },
      steps: { build: { ...none, model: "small" } },
    });
    made.type(usable, "coordinator", "effort", "");
    expect(made.startSave(usable).request.coordinator).toEqual({
      agent: null,
      model: "my-model",
      effort: null,
    });
  });

  it("keeps what was typed while the save was out", () => {
    const made = form();
    made.type(usable, 0, "model", "small");
    const { draft } = made.startSave(usable);
    made.type(usable, 0, "model", "large");
    made.settleSave(usable, draft, { kind: "saved", files: [] });
    expect(made.draft(usable).steps[0]?.model).toBe("large");
  });

  it.each([
    [
      "a refused save",
      (made: PipelinesForm) =>
        made.settleSave(usable, made.draft(usable), {
          kind: "refused",
          cause: "read-only",
        }),
    ],
    ["an unanswered save", (made: PipelinesForm) => made.failSave("read-only")],
  ])("shows the cause of %s and keeps the draft", (_what, fail) => {
    const made = form();
    made.type(usable, 0, "model", "small");
    made.startSave(usable);
    fail(made);
    expect(made.note).toEqual({ kind: "failed", cause: "read-only" });
    expect(made.draft(usable).steps[0]?.model).toBe("small");
    expect(made.canSave(usable, en)).toBe(true);
  });
});
