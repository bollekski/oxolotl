import { describe, expect, it } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  type Compose,
  type ComposeInput,
  composeView,
  followSetting,
  joinChosen,
  move,
  type PipelineStep,
  prefill,
  prefillChosen,
  resume,
  startRequest,
  toggle,
  toggleOffer,
  toggleStep,
  toggleStepsAll,
  typeSetup,
} from "../../src/host/plugin-ui/runs/compose-model.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import type { OfferedItem } from "../../src/host/ui-facade.contract/index.ts";

const en = textsFor("en", orca);

const item = (
  id: string,
  type: OfferedItem["type"],
  over: Partial<OfferedItem> = {},
): OfferedItem => ({
  id,
  type,
  title: id,
  parent: null,
  blocked: false,
  due: null,
  ...over,
});

const offered = [
  item("f", "feature"),
  item("f/010", "story", { parent: "f" }),
  item("f/020", "bug", { parent: "f", blocked: true }),
  item("debt/x", "debt"),
  item("todos/later", "todo"),
  item("todos/soon", "todo", { due: "2026-12-01" }),
];

const own = { agent: "claude", model: null, effort: null };

const steps: PipelineStep[] = [
  { id: "build", kind: "build", first: true, ...own },
  { id: "verify", kind: "verify", first: false, ...own },
];

const fix = { id: "fix", ...own };

const offers = [
  { agent: "claude", models: ["opus"], efforts: ["low", "high"] },
];

const empty: Compose = {
  ids: [],
  off: {},
  max: "",
  pipeline: "default",
  worktree: true,
  parallel: false,
  setups: {},
};

const chosen = (ids: string[], over: Partial<Compose> = {}): Compose => ({
  ...empty,
  ids,
  ...over,
});

const passed = (ids: string[]): ComposeInput["checks"] => ({
  kind: "checks",
  pipeline: { kind: "ok", steps, fix },
  items: ids.map((id) => ({ id, obstacle: null })),
});

const view = (compose: Compose, over: Partial<ComposeInput> = {}) =>
  composeView(
    {
      items: offered,
      dropped: [],
      compose,
      steps,
      fix,
      offers,
      checks: passed(compose.ids),
      query: "",
      ...over,
    },
    en,
  );

describe("prefillChosen", () => {
  it("chooses the offered ones in the given order along the last pipeline, without a cap", () => {
    const last = { items: ["debt/x"], pipeline: "careful", only: {}, max: 2 };
    expect(
      prefillChosen(
        ["f/020", "built", "f/010"],
        last,
        offered,
        ["careful", "default"],
        true,
      ),
    ).toEqual(chosen(["f/020", "f/010"], { pipeline: "careful" }));
  });

  it("takes the default pipeline without a last run", () => {
    expect(
      prefillChosen(["f/010"], null, offered, ["careful", "default"], true),
    ).toEqual(chosen(["f/010"]));
  });
});

describe("prefill", () => {
  it("opens empty on the default pipeline with the worktree preference off", () => {
    expect(prefill(null, offered, ["careful", "default"], false)).toEqual({
      compose: { ...empty, worktree: false },
      dropped: [],
    });
  });

  it("takes the last start as far as it is still offered, with a new worktree", () => {
    const last = {
      items: ["f/010", "gone", "debt/x"],
      pipeline: "careful",
      only: { verify: ["debt/x"] },
      max: 2,
    };
    expect(prefill(last, offered, ["careful", "default"], true)).toEqual({
      compose: {
        ids: ["f/010", "debt/x"],
        off: { verify: ["f/010"] },
        max: "2",
        pipeline: "careful",
        worktree: true,
        parallel: false,
        setups: {},
      },
      dropped: ["gone"],
    });
  });

  it("falls back to the default pipeline when the last one is gone", () => {
    const last = { items: [], pipeline: "gone", only: {}, max: null };
    expect(prefill(last, offered, ["default"], true).compose.pipeline).toBe(
      "default",
    );
  });
});

describe("resume", () => {
  const kept = chosen(["f/010", "debt/gone", "todos/soon"], {
    off: { verify: ["debt/gone", "todos/soon"] },
    max: "2",
    setups: { build: { model: "opus", effort: "high" } },
    parallel: true,
  });

  it("reopens the run as it was, without the items that are no longer offered", () => {
    expect(resume(kept, offered, ["default", "fast"])).toEqual({
      compose: {
        ...kept,
        ids: ["f/010", "todos/soon"],
        off: { verify: ["todos/soon"] },
      },
      dropped: ["debt/gone"],
    });
  });

  it("falls back to the preferred pipeline without the steps and setups of the one that is gone", () => {
    const { compose } = resume({ ...kept, pipeline: "removed" }, offered, [
      "fast",
      "default",
    ]);

    expect(compose).toMatchObject({ pipeline: "default", off: {}, setups: {} });
  });
});

describe("followSetting", () => {
  it.each([
    ["follows a changed setting", true, true, false, false],
    ["keeps the user's choice for this run", false, true, true, false],
    ["keeps a choice stored without its setting", true, null, false, true],
  ])("%s", (_, kept, before, now, worktree) => {
    expect(followSetting({ ...empty, worktree: kept }, before, now)).toEqual({
      ...empty,
      worktree,
    });
  });
});

describe("joinChosen", () => {
  const last = {
    items: ["debt/x"],
    pipeline: "default",
    only: {},
    max: null,
  };
  const join = (kept: Compose) =>
    joinChosen(["f/010", "f/020"], kept, last, offered, ["default"], true);

  it("adds the items to the end of an unfinished selection and keeps its settings", () => {
    const kept = chosen(["todos/soon", "gone", "f/020"], {
      max: "4",
      off: { verify: ["todos/soon"] },
    });
    expect(join(kept)).toEqual({
      compose: chosen(["todos/soon", "f/020", "f/010"], {
        max: "4",
        off: { verify: ["todos/soon"] },
      }),
      dropped: ["gone"],
    });
  });

  it("replaces a selection the user left as it opened", () => {
    expect(join(chosen(["debt/x"]))).toEqual({
      compose: chosen(["f/010", "f/020"]),
      dropped: [],
    });
  });
});

describe("the selection", () => {
  it("adds to the end and removes, forgetting the steps left out", () => {
    const left = chosen(["a", "b"], { off: { verify: ["a"] } });
    expect(toggle(left, "c").ids).toEqual(["a", "b", "c"]);
    expect(toggle(left, "a")).toMatchObject({
      ids: ["b"],
      off: { verify: [] },
    });
  });

  it("takes a feature's missing stories, and all of them leave when none is missing", () => {
    const one = toggleOffer(chosen(["f/020"]), ["f/010", "f/020"]);
    expect(one.ids).toEqual(["f/020", "f/010"]);
    expect(toggleOffer(one, ["f/010", "f/020"]).ids).toEqual([]);
  });

  it("moves an id and stops at the ends", () => {
    expect(move(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(move(["a", "b"], 0, -1)).toEqual(["a", "b"]);
  });
});

describe("startRequest", () => {
  it("names no step every item gets", () => {
    expect(startRequest(chosen(["f/010"]), steps, {})).toEqual({
      items: ["f/010"],
      pipeline: "default",
      worktree: true,
      parallel: false,
      max: null,
      only: {},
      setups: {},
      coordinator: null,
    });
  });

  it.each([
    [true, true],
    [false, false],
  ])(
    "asks for parallel runs only with a worktree (worktree %s)",
    (worktree, parallel) => {
      expect(
        startRequest(
          chosen(["f/010"], { worktree, parallel: true }),
          steps,
          {},
        ),
      ).toMatchObject({ worktree, parallel });
    },
  );

  it("names the items that get a step some skip", () => {
    const compose = toggleStep(chosen(["f/010", "f/020"]), "verify", "f/010");
    expect(startRequest(compose, steps, {})).toMatchObject({
      only: { verify: ["f/020"] },
    });
  });

  it("names a step no item gets as empty", () => {
    const all = toggleStepsAll(chosen(["f/010", "f/020"]), ["verify"]);
    expect(startRequest(all, steps, {})).toMatchObject({
      only: { verify: [] },
    });
    expect(toggleStepsAll(all, ["verify"]).off).toEqual({ verify: [] });
  });

  it("passes the setups on", () => {
    const setups = { verify: { agent: "claude", model: "opus", effort: null } };
    expect(startRequest(chosen(["f/010"]), steps, setups)).toMatchObject({
      setups,
    });
  });

  it("is null while the cap is no whole number from 1", () => {
    for (const max of ["0", "x", "1.5"])
      expect(startRequest(chosen(["f/010"], { max }), steps, {})).toBeNull();
  });
});

describe("composeView", () => {
  it("offers stories and bugs under their feature, then debts, then todos by due date", () => {
    expect(
      view(empty).groups.map((group) => [
        group.name,
        group.count,
        group.offers.map((offer) => offer.id),
      ]),
    ).toEqual([
      ["Stories and bugs", 2, ["f", "f/010", "f/020"]],
      ["Debts", 1, ["debt/x"]],
      ["Todos", 2, ["todos/soon", "todos/later"]],
    ]);
  });

  it("finds by title or id and says when nothing matches", () => {
    expect(view(empty, { query: "020" }).groups[0]?.offers).toHaveLength(2);
    expect(view(empty, { query: "zzz" }).offerNote).toEqual({
      text: 'No work item matches "zzz".',
      clear: true,
    });
  });

  it("locks the start without a task", () => {
    expect(view(empty)).toMatchObject({
      canStart: false,
      foot: "No work item chosen yet.",
      pre: { kind: "none" },
    });
  });

  it("starts once every condition is met and counts tasks per step", () => {
    const compose = chosen(["f/010", "f/020"], {
      off: { verify: ["f/010"] },
    });
    const shown = view(compose);
    expect(shown.canStart).toBe(true);
    expect(shown.foot).toBe("2 work items · build 2 · verify 1");
    expect(shown.stepButtons.map((button) => button.label)).toEqual([
      "verify: 1 of 2",
    ]);
    expect(shown.picks.map((pick) => pick.mark)).toEqual([
      "without verify",
      null,
    ]);
  });

  it("marks the picks beyond the cap, which the run does not take", () => {
    const shown = view(chosen(["f/010", "f/020"], { max: "1" }));
    expect(shown.picks[1]?.mark).toBe("beyond the cap");
    expect(shown.tags).toEqual(["max 1"]);
    expect(shown.foot).toBe("1 work item · build 1 · verify 1");
  });

  it("waits for the check", () => {
    expect(view(chosen(["f/010"]), { checks: null })).toMatchObject({
      canStart: false,
      pre: { kind: "checking" },
    });
  });

  it("names why an id cannot run and locks the start", () => {
    const shown = view(chosen(["f/020"]), {
      checks: {
        kind: "checks",
        pipeline: { kind: "ok", steps, fix },
        items: [{ id: "f/020", obstacle: { kind: "blocked", by: ["f/010"] } }],
      },
    });
    expect(shown.canStart).toBe(false);
    expect(shown.footBad).toBe(true);
    expect(shown.picks[0]?.why).toContain("blocked by f/010");
    expect(shown.foot).toMatch(/^Start blocked: 1 precondition is missing\./);
  });

  it("lists the pipeline's findings, also without a task", () => {
    const shown = view(empty, {
      steps: null,
      checks: {
        kind: "checks",
        pipeline: {
          kind: "findings",
          findings: [
            {
              severity: "error",
              pipeline: "default",
              file: ".oxolotl/pipelines/default.json",
              rule: "unknown-step",
              step: "ghost",
              stepFile: ".oxolotl/steps/ghost.md",
            },
          ],
        },
        items: [],
      },
    });
    expect(shown.request).toBeNull();
    expect(shown.pre).toMatchObject({
      kind: "list",
      missing: [{ ok: false, reason: expect.stringContaining("ghost") }],
    });
  });

  it("offers a button per later step", () => {
    const three: PipelineStep[] = [
      ...steps,
      { id: "polish", kind: "build", first: false, ...own },
    ];
    expect(
      view(chosen(["f/010"]), { steps: three }).stepButtons.map(
        (button) => button.label,
      ),
    ).toEqual(["verify: all", "polish: all"]);
  });
});

describe("the setups of a run", () => {
  it("shows every step and the fix step with the step's own model and effort", () => {
    const shown = view(chosen(["f/010"]));
    expect(shown.setups.map((row) => [row.id, row.model, row.effort])).toEqual([
      ["build", "", ""],
      ["verify", "", ""],
      ["fix", "", ""],
    ]);
    expect(shown.tags).toEqual([]);
  });

  it("tags a typed setup and sends it as the request's setups", () => {
    const typed = typeSetup(chosen(["f/010"]), "verify", {
      model: "opus",
      effort: "high",
    });
    const shown = view(typed);
    expect(shown.tags).toEqual([en.compose.tagSetup("verify", "opus", "high")]);
    expect(shown.request).toMatchObject({
      setups: { verify: { model: "opus", effort: "high" } },
    });
    expect(shown.canStart).toBe(true);
  });

  it("sends no setup for what equals the step's own", () => {
    const typed = typeSetup(chosen(["f/010"]), "verify", {
      model: "",
      effort: "",
    });
    const shown = view(typed);
    expect(shown.tags).toEqual([]);
    expect(shown.request).toMatchObject({ setups: {} });
  });

  it("locks on an effort without a model and names the step", () => {
    const typed = typeSetup(chosen(["f/010"]), "fix", {
      model: "",
      effort: "low",
    });
    const shown = view(typed);
    expect(shown.canStart).toBe(false);
    expect(shown.foot).toContain(en.compose.setupEffort("fix"));
  });
});
