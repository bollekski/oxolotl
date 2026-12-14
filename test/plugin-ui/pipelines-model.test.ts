import { describe, expect, it } from "vitest";
import {
  draftOf,
  effortOpen,
  effortWithoutModel,
  offerOf,
  saveRequestOf,
  withAgent,
} from "../../src/host/plugin-ui/pipelines/model.ts";
import { agentRow, fieldValue } from "../../src/host/plugin-ui/step-setups.ts";
import type {
  AgentOffer,
  EditablePipeline,
} from "../../src/host/ui-facade.contract/index.ts";

const offers: AgentOffer[] = [
  { agent: "claude", models: ["opus"], efforts: ["low", "high"] },
  { agent: "agy", models: ["gemini-3-pro-high"], efforts: null },
];
const role = { agent: null, model: "opus", effort: "high" };

const step = (id: string, kind: "build" | "verify" | "fix") => ({
  id,
  kind,
  agent: "claude",
  model: "opus",
  effort: "high",
  stepFile: `.oxolotl/steps/${id}.md`,
  sharedWith: [],
});

const pipeline: Extract<EditablePipeline, { kind: "usable" }> = {
  kind: "usable",
  name: "default",
  pipelineFile: ".oxolotl/pipelines/default.json",
  coordinator: { agent: "claude", model: "sonnet", effort: "medium" },
  steps: [step("build", "build"), step("verify", "verify"), step("fix", "fix")],
};

describe("pipelines page model", () => {
  it("offers the default agent's models for a role without agent", () => {
    expect(offerOf(offers, role, "claude")?.models).toEqual(["opus"]);
  });

  it("closes the effort of an agent whose model carries the level", () => {
    const agy = offerOf(offers, { ...role, agent: "agy" }, "claude");
    expect(effortOpen(agy)).toBe(false);
    expect(effortOpen(offerOf(offers, role, "claude"))).toBe(true);
  });

  it("keeps the effort open for an agent that is not installed", () => {
    expect(
      effortOpen(offerOf(offers, { ...role, agent: "codex" }, "claude")),
    ).toBe(true);
  });

  it("clears model and effort when the agent changes", () => {
    expect(withAgent("agy")).toEqual({
      agent: "agy",
      model: null,
      effort: null,
    });
  });

  it("reads the draft of a pipeline from its setups, without the step's other fields", () => {
    expect(draftOf(pipeline)).toEqual({
      coordinator: pipeline.coordinator,
      steps: [
        { agent: "claude", model: "opus", effort: "high" },
        { agent: "claude", model: "opus", effort: "high" },
        { agent: "claude", model: "opus", effort: "high" },
      ],
    });
  });

  it("names the coordinator, then the first step with an effort but no model", () => {
    const own = { agent: null, model: "opus", effort: "high" };
    const loose = { agent: null, model: null, effort: "low" };
    expect(
      effortWithoutModel(pipeline, {
        coordinator: own,
        steps: [own, own, own],
      }),
    ).toBeNull();
    expect(
      effortWithoutModel(pipeline, {
        coordinator: own,
        steps: [own, loose, own],
      }),
    ).toEqual({ step: "verify" });
    expect(
      effortWithoutModel(pipeline, {
        coordinator: loose,
        steps: [loose, loose, loose],
      }),
    ).toBe("coordinator");
  });

  it("saves the coordinator and each step by id", () => {
    const own = { agent: "claude", model: "opus", effort: "high" };
    const changed = { agent: "agy", model: null, effort: null };
    expect(
      saveRequestOf(pipeline, {
        coordinator: pipeline.coordinator,
        steps: [own, changed, own],
      }),
    ).toEqual({
      pipeline: "default",
      coordinator: pipeline.coordinator,
      steps: { build: own, verify: changed, fix: own },
    });
  });

  it("refuses a draft that lacks a step", () => {
    expect(() =>
      saveRequestOf(pipeline, { ...draftOf(pipeline), steps: [] }),
    ).toThrow(/lacks step build/);
  });

  it("reads an empty field as unset", () => {
    expect(fieldValue("  ")).toBeNull();
    expect(fieldValue(" opus ")).toBe("opus");
  });
});

it.each([
  ["new", ["high", "persistent"]],
  ["previous", ["high"]],
  ["small", []],
  ["custom", ["high", "persistent"]],
])("offers efforts for %s in the editor and run dialogs", (model, expected) => {
  const available = [
    {
      agent: "agent",
      models: ["new", "previous", "small"],
      efforts: ["high", "persistent"],
      effortsByModel: {
        new: ["high", "persistent"],
        previous: ["high"],
        small: null,
      },
    },
  ];
  const setup = { agent: "agent", model, effort: "custom" };
  expect(offerOf(available, setup, "agent")?.efforts).toEqual(expected);
  const row = agentRow(
    { ...setup, id: "build", model: "new" },
    available,
    { model, effort: "custom" },
    undefined,
  );
  expect(row.efforts).toEqual(expected);
  expect(row.effort).toBe("custom");
});
