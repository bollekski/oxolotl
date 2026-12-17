import { describe, expect, it } from "vitest";
import activate from "../../src/host/plugin-worker/main.ts";
import {
  type ComposeDraft,
  DEFAULT_MAP_SETTINGS,
  type EditorState,
  type EditorStateAnswer,
  FIRST_EDITOR_STATE,
} from "../../src/host/ui-facade.contract/index.ts";
import { type FakeOrcaHost, fakeOrcaHost } from "../fake-orca-host/index.ts";

const project = "/home/user/project";
const key = `map.settings:${project}`;

function started(host: FakeOrcaHost): FakeOrcaHost {
  activate(host.orca);
  return host;
}

const left: EditorState = {
  page: "runs",
  list: { tab: "debts", query: "login", open: ["release-1"] },
  run: "run_2",
  lastStart: {
    items: ["a/010"],
    pipeline: "default",
    only: { verify: [] },
    max: 3,
  },
  startChoice: {
    pipeline: "default",
    worktree: true,
    agent: "claude",
    model: "haiku",
    effort: "",
    template: "default/build",
  },
  composing: {
    run: {
      ids: ["a/010", "a/020"],
      off: { verify: ["a/020"] },
      max: "2",
      setups: { build: { model: "opus", effort: "high" } },
      pipeline: "default",
      worktree: true,
      parallel: false,
    },
    worktreeSetting: false,
    query: "login",
    shown: false,
  },
};

const ask = (host: FakeOrcaHost) =>
  host.request("editor.state", { project }) as Promise<EditorStateAnswer>;

describe("editor.state", () => {
  it("answers no state on the first start", async () => {
    expect(await ask(started(fakeOrcaHost()))).toEqual({
      kind: "state",
      state: null,
    });
  });

  it("keeps the state per project across a restart of the worker", async () => {
    const host = started(fakeOrcaHost());
    await host.request("editor.saveState", { project, state: left });

    expect(await ask(started(host.restart()))).toEqual({
      kind: "state",
      state: left,
    });
  });

  it("shares the project's entry with the map settings without either overwriting the other", async () => {
    const host = started(fakeOrcaHost());
    const settings = { ...DEFAULT_MAP_SETTINGS, level: "release-1" };
    await Promise.all([
      host.request("map.saveSettings", { project, settings }),
      host.request("editor.saveState", { project, state: left }),
    ]);
    await host.request("map.saveSettings", { project, settings });

    expect(await ask(host)).toEqual({ kind: "state", state: left });
    expect(await host.request("map.settings", { project })).toEqual({
      kind: "settings",
      settings,
    });
  });

  it("names the key and the broken value of an unusable state, which the next save replaces", async () => {
    const host = started(
      fakeOrcaHost({
        storage: {
          [key]: { ...DEFAULT_MAP_SETTINGS, editor: { page: "loops" } },
        },
      }),
    );
    expect(await ask(host)).toEqual({
      kind: "error",
      cause: expect.stringMatching(
        /under "map\.settings:.*page must be one of map, list, board, runs, pipelines, settings, companion, got "loops"/,
      ),
    });

    await host.request("editor.saveState", {
      project,
      state: FIRST_EDITOR_STATE,
    });
    expect(await ask(host)).toEqual({
      kind: "state",
      state: FIRST_EDITOR_STATE,
    });
  });

  it("opens a state stored without a choice of the dialog Start", async () => {
    const { startChoice: _, ...before } = left;
    const host = started(
      fakeOrcaHost({
        storage: { [key]: { ...DEFAULT_MAP_SETTINGS, editor: before } },
      }),
    );

    expect(await ask(host)).toEqual({
      kind: "state",
      state: { ...left, startChoice: null },
    });
  });

  it("opens a state stored before the editor kept an unfinished run", async () => {
    const { composing: _, ...before } = left;
    const host = started(
      fakeOrcaHost({
        storage: { [key]: { ...DEFAULT_MAP_SETTINGS, editor: before } },
      }),
    );

    expect(await ask(host)).toEqual({
      kind: "state",
      state: { ...left, composing: null },
    });
  });

  it("shows a run stored while Compose run was a dialog", async () => {
    const {
      shown: _,
      worktreeSetting: __,
      ...composing
    } = left.composing as ComposeDraft;
    const host = started(
      fakeOrcaHost({
        storage: {
          [key]: { ...DEFAULT_MAP_SETTINGS, editor: { ...left, composing } },
        },
      }),
    );

    expect(await ask(host)).toEqual({
      kind: "state",
      state: {
        ...left,
        composing: { ...composing, worktreeSetting: null, shown: true },
      },
    });
  });

  it("refuses an unfinished run without its start conditions", async () => {
    const host = started(fakeOrcaHost());
    const { worktree: _, ...run } = left.composing?.run ?? {};
    await expect(
      host.request("editor.saveState", {
        project,
        state: { ...left, composing: { run, query: "" } },
      }),
    ).rejects.toThrow("editor state: composing must be");
  });

  it("refuses a state of the wrong shape", async () => {
    const host = started(fakeOrcaHost());
    await expect(
      host.request("editor.saveState", { project, state: { page: "map" } }),
    ).rejects.toThrow("editor state: run must be");
  });
});
