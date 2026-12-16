import { describe, expect, it } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import type {
  Compose,
  PipelineStep,
} from "../../src/host/plugin-ui/runs/compose-model.ts";
import {
  type PreviewAnswer,
  previewRequest,
  startPreview,
} from "../../src/host/plugin-ui/runs/compose-preview-model.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import type { OfferedItem } from "../../src/host/ui-facade.contract/index.ts";

const en = textsFor("en", orca);

const item = (id: string, title: string): OfferedItem => ({
  id,
  type: "story",
  title,
  parent: null,
  blocked: false,
  due: null,
});

const items = [
  item("f", "Shop"),
  item("f/010", "Cart"),
  item("f/020", "Pay"),
  item("g", "Tidy"),
];

const own = { agent: "claude", model: null, effort: null };
const steps: PipelineStep[] = [
  { id: "build", kind: "build", first: true, ...own },
  { id: "verify", kind: "verify", first: false, ...own },
];

const chosen = (over: Partial<Compose> = {}): Compose => ({
  ids: ["f/010", "f/020", "g"],
  off: {},
  max: "",
  pipeline: "default",
  worktree: true,
  parallel: true,
  setups: {},
  ...over,
});

const twoRuns: PreviewAnswer = {
  kind: "preview",
  runs: [
    { items: ["g"], place: { kind: "worktree", branch: "run/g" } },
    {
      items: ["f/020", "f/010"],
      place: { kind: "worktree", branch: "run/f/020" },
    },
  ],
};

const preview = (
  compose: Compose,
  answer: PreviewAnswer | null = twoRuns,
  known: PipelineStep[] | null = steps,
) => startPreview({ items, compose, steps: known, answer }, en);

describe("previewRequest", () => {
  it("asks for the selection with its limit, and never for parallel runs in this checkout", () => {
    expect(previewRequest(chosen({ max: "2", worktree: false }))).toEqual({
      items: ["f/010", "f/020", "g"],
      worktree: false,
      parallel: false,
      max: 2,
    });
  });

  it.each([
    ["an empty selection", { ids: [] }],
    ["an invalid limit", { max: "x" }],
  ])("asks nothing for %s", (_, over) => {
    expect(previewRequest(chosen(over))).toBeNull();
    expect(preview(chosen(over))).toEqual({ kind: "none" });
  });
});

describe("startPreview", () => {
  it("names each run with its branch and its items, both in the order of the answer", () => {
    expect(preview(chosen())).toEqual({
      kind: "runs",
      count: "2 runs side by side",
      runs: [
        { title: "Tidy", place: "run/g", items: ["Tidy"] },
        {
          title: "Shop · 2 work items",
          place: "run/f/020",
          items: ["Pay", "Cart"],
        },
      ],
      unreviewed: null,
    });
  });

  it("names this checkout and its branch", () => {
    const answer: PreviewAnswer = {
      kind: "preview",
      runs: [{ items: ["g"], place: { kind: "checkout", branch: "main" } }],
    };
    expect(preview(chosen({ ids: ["g"] }), answer)).toMatchObject({
      count: "1 run",
      runs: [{ place: "This checkout · main" }],
    });
  });

  it("names the items the run takes without a review, not those beyond the limit", () => {
    const compose = chosen({ max: "2", off: { verify: ["f/020", "g"] } });
    expect(preview(compose)).toMatchObject({
      unreviewed: "Without review: Pay",
    });
  });

  it("names every item when the pipeline has no review", () => {
    expect(preview(chosen(), twoRuns, steps.slice(0, 1))).toMatchObject({
      unreviewed: "Without review: Cart, Pay, Tidy",
    });
  });

  it("waits for the answer and passes on why there is none", () => {
    expect(preview(chosen(), null)).toEqual({ kind: "checking" });
    expect(
      preview(chosen(), { kind: "error", cause: "reqs/g.md is broken" }),
    ).toEqual({ kind: "bad", text: "reqs/g.md is broken" });
  });
});
