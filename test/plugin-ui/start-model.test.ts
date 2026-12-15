import { describe, expect, it } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  type ChecksAnswer,
  COORDINATOR,
  EMPTY_DRAFT,
  pickAgent,
  pickPipeline,
  pickRoleAgent,
  pickStep,
  pickTemplate,
  type StartInput,
  type StartLists,
  startView,
  talkReasonOf,
  typeSetup,
} from "../../src/host/plugin-ui/start/model.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import type {
  ItemObstacle,
  PipelineCheck,
  StartChoice,
  TalkReason,
} from "../../src/host/ui-facade.contract/index.ts";

const en = textsFor("en", orca);

const role = { agent: "claude", model: null, effort: null };

const buildStep = { id: "build", kind: "build" as const, ...role };
const verifyStep = {
  id: "verify",
  kind: "verify" as const,
  agent: "claude",
  model: "opus",
  effort: "low",
};
const fixStep = { id: "fix", kind: "fix" as const, ...role };

const line = (name: string) => ({
  name,
  usable: {
    coordinator: role,
    steps: [buildStep, verifyStep],
    fix: fixStep,
  },
});

const offer = (agent: string) => ({
  agent,
  models: ["opus", "m-1"],
  efforts: ["low", "high"],
});

const lists: StartLists = {
  pipelines: {
    kind: "pipelines",
    pipelines: [line("default"), line("quick")],
    agents: { kind: "agents", agents: [offer("claude"), offer("codex")] },
  },
  settings: {
    kind: "settings",
    defaults: {
      kind: "defaults",
      agent: "codex",
      byAgent: {
        claude: { model: "haiku", effort: "" },
        codex: { model: "m-1", effort: "high" },
      },
      prompt: "Take s.",
      talkPrompts: {
        "ready-for-human": null,
        "needs-info": "Ask me about s.",
        "needs-triage": null,
        raw: null,
      },
    },
    steps: {
      kind: "prompts",
      prompts: [
        { pipeline: "default", step: "build", prompt: "Build s." },
        { pipeline: "quick", step: "build", prompt: "Build s." },
        { pipeline: "default", step: "verify", prompt: "Verify s." },
      ],
    },
  },
};

const steps: PipelineCheck = {
  kind: "ok",
  steps: [
    { ...buildStep, first: true },
    { ...verifyStep, first: false },
  ],
  fix: fixStep,
};

const checked = (
  obstacle: ItemObstacle | null = null,
  pipeline: PipelineCheck = steps,
  name = "default",
): ChecksAnswer => ({
  pipeline: name,
  answer: { kind: "checks", pipeline, items: [{ id: "s", obstacle }] },
});

const view = (over: Partial<StartInput> = {}) =>
  startView(
    {
      target: { id: "s", title: "S", built: false, talk: null },
      draft: EMPTY_DRAFT,
      last: null,
      lists,
      checks: checked(),
      faultText: (fault) => fault.fault,
      ...over,
    },
    en,
  );

const built = { id: "s", title: "S", built: true, talk: null };

const remembered: StartChoice = {
  pipeline: "quick",
  worktree: false,
  agent: "claude",
  model: "opus",
  effort: "low",
  template: "default/verify",
};

const single = { ...EMPTY_DRAFT, mode: "single" as const };

describe("a run over the entry", () => {
  it("distinguishes an empty pipeline list and still lets the user start a session", () => {
    const empty = {
      ...lists,
      pipelines: {
        kind: "pipelines" as const,
        pipelines: [],
        agents: { kind: "agents" as const, agents: [offer("codex")] },
      },
    };
    const shown = view({ lists: empty });
    expect(shown.pipeline).toEqual({ kind: "empty" });
    expect(shown.checkFor).toBeNull();
    expect(shown.start).toBeNull();
    expect(view({ lists: empty, draft: single }).start?.kind).toBe("session");
  });

  it("locks an unusable pipeline until the dialog lists a usable configuration", () => {
    if (lists.pipelines?.kind !== "pipelines") throw new Error("no pipelines");
    const shown = view({
      lists: {
        ...lists,
        pipelines: {
          ...lists.pipelines,
          pipelines: [{ name: "default", usable: null }],
        },
      },
      checks: checked(null, steps),
    });
    expect(shown.start).toBeNull();
  });

  it("starts the default pipeline with every step in a new worktree on the first start", () => {
    expect(view().start).toEqual({
      kind: "run",
      request: {
        items: ["s"],
        pipeline: "default",
        worktree: true,
        parallel: false,
        max: null,
        only: {},
        setups: {},
        coordinator: null,
      },
    });
  });

  it("opens on the remembered pipeline and switches", () => {
    const shown = view({
      last: remembered,
      checks: checked(null, steps, "quick"),
    });
    expect(shown.start).toMatchObject({
      request: { pipeline: "quick", worktree: false },
    });
  });

  it("waits for the checks of the chosen pipeline, not of another one", () => {
    const shown = view({ draft: { ...EMPTY_DRAFT, pipeline: "quick" } });
    expect(shown.checkFor).toBe("quick");
    expect(shown.checks).toEqual({ kind: "checking" });
    expect(shown.lock).toBe(en.start.lockChecking);
    expect(shown.start).toBeNull();
  });

  it("locks the start and says why the entry is outside the frontier", () => {
    const shown = view({ checks: checked({ kind: "blocked", by: ["t"] }) });
    expect(shown.checks).toEqual({
      kind: "list",
      met: 1,
      missing: [
        {
          label: "s cannot run here",
          reason:
            "Open dependencies block this item: t. Finish them before starting the run.",
        },
      ],
    });
    expect(shown.lock).toBe(en.start.lockMissing(1));
  });

  it("lists every finding of the pipeline", () => {
    const shown = view({
      checks: checked(null, {
        kind: "findings",
        findings: [
          {
            severity: "error",
            pipeline: "default",
            file: "p.json",
            rule: "unknown-step",
            step: "ghost",
            stepFile: ".oxolotl/steps/ghost.md",
          },
        ],
      }),
    });
    expect(shown.checks).toMatchObject({
      missing: [{ label: "Pipeline default · p.json" }],
    });
    expect(shown.start).toBeNull();
  });
});

describe("the steps of a run", () => {
  const stepsOf = (shown: ReturnType<typeof view>) =>
    shown.pipeline.kind === "ok" ? shown.pipeline.steps : [];

  it("shows every step on, then the fix step without a switch", () => {
    expect(stepsOf(view()).map((row) => [row.id, row.on])).toEqual([
      ["build", true],
      ["verify", true],
      ["fix", null],
    ]);
  });

  it("starts a built entry without the build steps and sends them as skipped", () => {
    const shown = view({
      target: built,
      checks: checked({ kind: "delivery", delivery: "built" }),
    });
    expect(stepsOf(shown).map((row) => row.on)).toEqual([false, true, null]);
    expect(shown.lock).toBeNull();
    expect(shown.start).toMatchObject({
      request: { only: { build: [] } },
    });
  });

  it("locks once the built entry is no longer built", () => {
    const shown = view({
      target: built,
      checks: checked({ kind: "delivery", delivery: "verified" }),
    });
    expect(shown.checks).toMatchObject({
      missing: [{ reason: en.start.notBuilt("verified") }],
    });
    expect(shown.start).toBeNull();
  });

  it("takes a built entry along with its build step once the user turns it on", () => {
    const shown = view({
      target: built,
      draft: pickStep(EMPTY_DRAFT, "build", true),
      checks: checked({ kind: "delivery", delivery: "built" }),
    });
    expect(stepsOf(shown)[0]?.on).toBe(true);
    expect(shown.lock).toBe(en.start.lockMissing(1));
  });

  it("takes a closed todo that awaits its check", () => {
    expect(
      view({ target: built, checks: checked({ kind: "closed" }) }).lock,
    ).toBeNull();
  });

  it("locks when every step is turned off", () => {
    const off = pickStep(
      pickStep(EMPTY_DRAFT, "build", false),
      "verify",
      false,
    );
    const shown = view({ draft: off });
    expect(shown.lock).toBe(en.start.lockNoStep);
    expect(shown.start).toBeNull();
  });

  it("locks on an effort without a model and names the step", () => {
    const shown = view({
      draft: typeSetup(EMPTY_DRAFT, "build", { model: "", effort: "high" }),
    });
    expect(shown.lock).toBe(en.start.lockStepEffort("build"));
  });

  it("keeps a blocked open entry locked when the build step is turned off", () => {
    const shown = view({
      draft: pickStep(EMPTY_DRAFT, "build", false),
      checks: checked({ kind: "blocked", by: ["t"] }),
    });
    expect(shown.checks).toMatchObject({
      missing: [
        {
          reason:
            "Open dependencies block this item: t. Finish them before starting the run.",
        },
      ],
    });
    expect(shown.start).toBeNull();
  });

  it("excludes a skipped step's setup and restores its validation when enabled again", () => {
    const draft = typeSetup(pickStep(EMPTY_DRAFT, "verify", false), "verify", {
      model: "",
      effort: "high",
    });
    expect(view({ draft }).start).toMatchObject({
      request: { only: { verify: [] }, setups: {} },
    });
    const reenabled = view({ draft: pickStep(draft, "verify", true) });
    expect(reenabled.lock).toBe(
      "verify: effort needs a model. Enter one or clear the effort.",
    );
  });

  it("sends the setups that differ from the step's own, and only those", () => {
    let draft = typeSetup(EMPTY_DRAFT, "verify", {
      model: "m-1",
      effort: "high",
    });
    draft = typeSetup(draft, "build", { model: "", effort: "" });
    draft = typeSetup(draft, "fix", { model: "opus", effort: "" });
    expect(view({ draft }).start).toMatchObject({
      request: {
        setups: {
          verify: { agent: "claude", model: "m-1", effort: "high" },
          fix: { agent: "claude", model: "opus", effort: null },
        },
        coordinator: null,
      },
    });
  });

  it("sends another agent for a step without the model and effort of its own one", () => {
    const draft = pickRoleAgent(
      typeSetup(EMPTY_DRAFT, "verify", { model: "m-1", effort: "high" }),
      "verify",
      "codex",
    );
    expect(view({ draft }).start).toMatchObject({
      request: {
        setups: { verify: { agent: "codex", model: null, effort: null } },
      },
    });
  });

  it("sends the coordinator's agent, model and effort picked for the run", () => {
    const draft = typeSetup(
      pickRoleAgent(EMPTY_DRAFT, COORDINATOR, "codex"),
      COORDINATOR,
      { model: "m-1", effort: "high" },
    );
    expect(view({ draft }).start).toMatchObject({
      request: {
        setups: {},
        coordinator: { agent: "codex", model: "m-1", effort: "high" },
      },
    });
  });

  it("locks the start while the coordinator has an effort without a model", () => {
    const draft = typeSetup(EMPTY_DRAFT, COORDINATOR, {
      model: "",
      effort: "high",
    });
    expect(view({ draft }).lock).toBe(
      "Coordinator: effort needs a model. Enter one or clear the effort.",
    );
  });

  it("sends no setup for a typed value equal to the step's own", () => {
    const draft = typeSetup(EMPTY_DRAFT, "verify", {
      model: "opus",
      effort: "low",
    });
    expect(view({ draft }).start).toMatchObject({ request: { setups: {} } });
  });

  it("drops steps and setups when another pipeline is picked", () => {
    const typed = typeSetup(pickStep(EMPTY_DRAFT, "build", false), "verify", {
      model: "m-1",
      effort: "",
    });
    const shown = view({
      draft: pickPipeline(typed, "quick"),
      checks: checked(null, steps, "quick"),
    });
    expect(shown.start).toMatchObject({
      request: { pipeline: "quick", only: {}, setups: {} },
    });
  });
});

describe("a talk with the user", () => {
  const talk = (reason: TalkReason) => ({
    id: "s",
    title: "S",
    built: false,
    talk: reason,
  });

  it.each([
    ["ready-for-human", null, "ready-for-human"],
    ["needs-info", null, "needs-info"],
    ["needs-triage", "raw", "needs-triage"],
    ["ready-for-agent", "raw", "raw"],
    [null, "raw", "raw"],
    [null, "cut", null],
    ["ready-for-agent", null, null],
  ] as const)(
    "takes disposition %s and maturity %s as %s",
    (disposition, maturity, reason) => {
      expect(talkReasonOf({ disposition, maturity })).toBe(reason);
    },
  );

  it("starts a session in the project's folder and keeps the remembered worktree and template", () => {
    const shown = view({
      target: talk("ready-for-human"),
      last: { ...remembered, worktree: true },
    });

    expect(shown).toMatchObject({ modes: [], mode: "talk", templates: [] });
    expect(shown.start).toEqual({
      kind: "session",
      request: {
        item: "s",
        agent: "claude",
        model: "opus",
        effort: "low",
        prompt: "s: What information do you need from me?",
        worktree: false,
      },
    });
    expect(shown.choice).toMatchObject({
      worktree: true,
      template: "default/verify",
    });
  });

  it("prefers the prompt of the setting, and what the user typed over both", () => {
    const target = talk("needs-info");

    expect(view({ target }).prompt).toBe("Ask me about s.");
    expect(
      view({ target, draft: { ...EMPTY_DRAFT, prompt: "Mine." } }).prompt,
    ).toBe("Mine.");
  });

  it("waits for the settings before it fills the prompt", () => {
    const shown = view({
      target: talk("raw"),
      lists: { ...lists, settings: null },
    });

    expect(shown.prompt).toBe("");
    expect(shown.lock).toBe("Waiting for the settings …");
  });

  it("does not substitute the default talk prompt when settings fail", () => {
    const shown = view({
      target: talk("raw"),
      lists: { ...lists, settings: { kind: "error", cause: "Read failed" } },
    });
    expect(shown.settingsFault).toBe("Read failed");
    expect(shown.prompt).toBe("");
    expect(shown.start).toBeNull();
  });
});

describe("a single session", () => {
  it("takes the agent of the settings with its model, effort and the prompt of the setting", () => {
    expect(view({ draft: single }).start).toEqual({
      kind: "session",
      request: {
        item: "s",
        agent: "codex",
        model: "m-1",
        effort: "high",
        prompt: "Take s.",
        worktree: true,
      },
    });
  });

  it("offers the setting first, then each step brief once", () => {
    expect(view({ draft: single }).templates.map((t) => t.key)).toEqual([
      "setting",
      "default/build",
      "default/verify",
    ]);
  });

  it("opens on a pipeline even after a single session", () => {
    expect(view({ last: remembered }).mode).toBe("pipeline");
  });

  it("takes the remembered choice for a single session", () => {
    expect(view({ last: remembered, draft: single }).start).toEqual({
      kind: "session",
      request: {
        item: "s",
        agent: "claude",
        model: "opus",
        effort: "low",
        prompt: "Verify s.",
        worktree: false,
      },
    });
  });

  it("follows the new agent's defaults after another agent is picked", () => {
    const shown = view({
      last: remembered,
      draft: pickAgent({ ...single, model: "typed" }, "codex"),
    });
    expect([shown.model, shown.effort]).toEqual(["m-1", "high"]);
    expect(shown.agents).toMatchObject({ offer: offer("codex") });
    expect(shown.efforts).toEqual(["low", "high"]);
  });

  it("refills the prompt from another template", () => {
    const typed = { ...single, prompt: "Mine." };
    expect(view({ draft: typed }).prompt).toBe("Mine.");
    expect(view({ draft: pickTemplate(typed, "default/build") }).prompt).toBe(
      "Build s.",
    );
  });

  it.each([
    [{ model: "", effort: "high" }, en.start.lockEffort],
    [{ prompt: "  " }, en.start.lockPrompt],
  ])("locks %j", (typed, lock) => {
    expect(view({ draft: { ...single, ...typed } }).lock).toBe(lock);
  });

  it("words a fault of the settings and still offers the step briefs", () => {
    if (lists.settings?.kind !== "settings") throw new Error("no settings");
    const shown = view({
      draft: single,
      lists: {
        ...lists,
        settings: {
          ...lists.settings,
          defaults: {
            kind: "setting",
            fault: { fault: "not-text", setting: "agent" },
          },
        },
      },
    });
    expect(shown.settingsFault).toBe("not-text");
    expect(shown.start).toMatchObject({
      request: { agent: "claude", model: null, prompt: "Build s." },
    });
  });

  it("locks while no agent is installed", () => {
    if (lists.pipelines?.kind !== "pipelines") throw new Error("no pipelines");
    const shown = view({
      draft: single,
      lists: {
        ...lists,
        pipelines: {
          ...lists.pipelines,
          agents: { kind: "agents", agents: [] },
        },
      },
    });
    expect(shown.lock).toBe(en.start.lockNoAgent);
  });
});
