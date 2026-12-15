import { describe, expect, it } from "vitest";
import { herdr } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  keptChoice,
  StartForm,
  sentOf,
  startedText,
} from "../../src/host/plugin-ui/native/start.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import {
  FIRST_EDITOR_STATE,
  type StartChoice,
} from "../../src/host/ui-facade.contract/index.ts";

// Story portable-views/130-native-forms: the state of the pane's start dialog.

const en = textsFor("en", herdr);

const pick = { agent: "alpha", model: null, effort: null };

function form() {
  const made = new StartForm(
    { id: "010-ready", title: "Ready story", built: false, talk: null },
    null,
  );
  made.settle({
    pipelines: {
      kind: "pipelines",
      pipelines: [
        {
          name: "default",
          usable: {
            coordinator: pick,
            steps: [{ ...pick, id: "build", kind: "build" }],
            fix: null,
          },
        },
      ],
      agents: {
        kind: "agents",
        agents: [{ agent: "alpha", models: [], efforts: null }],
      },
    },
    settings: {
      kind: "settings",
      defaults: {
        kind: "defaults",
        agent: "alpha",
        byAgent: {},
        prompt: "Work on 010-ready",
        talkPrompts: {
          "ready-for-human": null,
          "needs-info": null,
          "needs-triage": null,
          raw: null,
        },
      },
      steps: { kind: "prompts", prompts: [] },
    },
  });
  return made;
}

function single() {
  const made = form();
  made.change({
    ...made.draft,
    mode: "single",
    model: "small",
    effort: "low",
  });
  return made;
}

describe("native start", () => {
  it("sends a single session with agent, model, effort and prompt", () => {
    expect(single().startCall(en)?.call).toMatchObject({
      kind: "session",
      request: {
        item: "010-ready",
        agent: "alpha",
        model: "small",
        effort: "low",
        prompt: "Work on 010-ready",
      },
    });
  });

  it("starts once while a start is out", () => {
    const made = single();
    expect(made.startCall(en)).not.toBeNull();
    expect(made.startCall(en)).toBeNull();
  });

  it("keeps the inputs and shows the cause of a failed start until a change", () => {
    const made = single();
    made.startCall(en);
    made.fail("No terminal.");
    expect(made.failure).toBe("No terminal.");
    expect(made.view(en)).toMatchObject({ model: "small", effort: "low" });
    expect(made.startCall(en)).not.toBeNull();
    made.fail("No terminal.");
    made.change({ ...made.draft, model: "large" });
    expect(made.failure).toBeNull();
  });

  it("asks the start conditions once, and again after a failed start", () => {
    const made = form();
    expect(made.checkToAsk(en)).toBe("default");
    expect(made.checkToAsk(en)).toBeNull();
    made.fail("No terminal.");
    expect(made.checkToAsk(en)).toBe("default");
  });

  it("drops the conditions of a pipeline no longer asked for", () => {
    const made = form();
    made.checkToAsk(en);
    made.answerChecks("other", { kind: "error", cause: "late" });
    expect(made.checks).toBeNull();
    made.answerChecks("default", { kind: "error", cause: "now" });
    expect(made.checks?.pipeline).toBe("default");
  });

  it("asks no conditions for a single session", () => {
    expect(single().checkToAsk(en)).toBeNull();
  });

  it.each([
    [
      { kind: "launched", terminal: "t1" },
      { kind: "started", runId: null },
    ],
    [
      { kind: "started", runId: "run_1" },
      { kind: "started", runId: "run_1" },
    ],
    [
      { kind: "refused", cause: "blocked" },
      { kind: "failed", message: "blocked" },
    ],
    [
      { kind: "runner-failed", code: "consent_required", cause: "ask" },
      {
        kind: "failed",
        message: en.start.runnerAnswered("consent_required", "ask"),
      },
    ],
    [
      { kind: "runner-failed", code: null, cause: "gone" },
      { kind: "failed", message: "gone" },
    ],
  ] as const)("words the answer %o", (answer, sent) => {
    expect(sentOf(answer, en)).toEqual(sent);
  });

  it("says what started", () => {
    const sending = single().startCall(en);
    if (sending === null) throw new Error("the session is locked");
    expect(startedText(sending.call, "010-ready", en)).toBe(
      en.start.startedSession(en.agentName("alpha"), "010-ready"),
    );
  });

  it("keeps the choice over the stored editor state", () => {
    const choice: StartChoice = form().view(en).choice;
    expect(keptChoice(null, choice)).toEqual({
      ...FIRST_EDITOR_STATE,
      startChoice: choice,
    });
  });
});
