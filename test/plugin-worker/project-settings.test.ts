import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contextFile } from "../../src/cross-cutting/product.model/index.ts";
import activate from "../../src/host/plugin-worker/main.ts";
import { handleEvolution } from "../../src/host/ui-facade/evolution.ts";
import {
  projectSettingsRequests,
  requests,
} from "../../src/host/ui-facade.contract/index.ts";
import { gitProject, removeProject } from "../cli/project.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";
import { recording } from "../logic/run-project.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";

let project: string;
beforeEach(async () => {
  project = await gitProject("stages");
});
afterEach(() => removeProject(project));

function worker() {
  const host = fakeOrcaHost();
  activate(host.orca);
  return {
    host,
    read: () => host.request(projectSettingsRequests.read, { project }),
    watch: () => host.request(requests.workWatch, { project }),
  };
}

describe("project.settings", () => {
  it("saves the worktree choice for the project and reads it on reopening", async () => {
    const home = await mkdtemp(join(tmpdir(), "oxo-preferences-"));
    try {
      for (const key of ["HOME", "XDG_CONFIG_HOME", "APPDATA"])
        vi.stubEnv(key, home);
      const { host } = worker();
      await host.request(projectSettingsRequests.saveWorktree, {
        project,
        worktree: false,
      });
      expect(await worker().read()).toMatchObject({
        kind: "settings",
        settings: { worktree: false },
      });
    } finally {
      vi.unstubAllEnvs();
      await rm(home, { recursive: true, force: true });
    }
  });

  it("shows the effective stage skills, current scale and the sources of project and pipeline gates", async () => {
    await writeContextFile(
      project,
      settingsJson({
        work: { tracker: "github" },
        skillset: "example",
        size: "m",
        risk: "high",
        verify: { check: "npm run verify" },
        stages: [1, 2],
        skills: { "stage-1": "stage-brief", "stage-2": "custom-sizing" },
      }),
    );

    expect(await worker().read()).toEqual({
      kind: "settings",
      settings: {
        worktree: true,
        initialized: true,
        backend: "github",
        size: "m",
        risk: "high",
        stages: [
          {
            number: 1,
            reached: true,
            effectiveSkill: { name: "stage-brief", source: "map" },
          },
          {
            number: 2,
            reached: false,
            effectiveSkill: { name: "custom-sizing", source: "map" },
          },
        ],
        gates: [
          {
            kind: "verify",
            label: "check",
            command: "npm run verify",
            source: contextFile,
          },
          {
            kind: "merge",
            pipeline: "default",
            mode: "human",
            source: ".oxolotl/pipelines/default.json",
          },
        ],
        skills: { "stage-1": "stage-brief", "stage-2": "custom-sizing" },
      },
    });
  });

  it("shows init defaults in a project without settings and refreshes when the file first appears", async () => {
    await rm(join(project, ".oxolotl"), { recursive: true });
    await rm(join(project, "reqs"), { recursive: true });
    const { host, read, watch } = worker();
    expect(await read()).toEqual({
      kind: "settings",
      settings: {
        worktree: true,
        initialized: false,
        backend: "local",
        size: null,
        risk: null,
        gates: [],
        stages: [],
        skills: {},
      },
    });
    expect(await watch()).toMatchObject({ kind: "unwatched" });

    await writeContextFile(project, settingsJson({ size: "xs", risk: "low" }));

    await vi.waitFor(() =>
      expect(host.posts).toContainEqual({
        event: "work.changed",
        payload: { project },
      }),
    );
    expect(await read()).toMatchObject({
      kind: "settings",
      settings: { initialized: true, size: "xs", risk: "low" },
    });
  });

  it("posts work.changed for a settings edit and reads the new settings", async () => {
    const { host, read, watch } = worker();
    expect(await watch()).toMatchObject({ kind: "watching" });

    await writeContextFile(
      project,
      settingsJson({ size: "s", risk: "medium" }),
    );

    await vi.waitFor(() =>
      expect(host.posts).toContainEqual({
        event: "work.changed",
        payload: { project },
      }),
    );
    expect(await read()).toMatchObject({
      kind: "settings",
      settings: { initialized: true, size: "s", risk: "medium" },
    });
  });

  it("reports invalid settings with the source file", async () => {
    await writeContextFile(project, "{");

    expect(await worker().read()).toMatchObject({
      kind: "error",
      cause: expect.stringContaining(`${join(contextFile)}: invalid JSON`),
    });
  });
});

it("rechecks pending answers at launch even after a ready status", async () => {
  await writeContextFile(project, settingsJson({ evolution: "on-demand" }));
  const host = fakeOrcaHost({
    workspaces: [{ id: "ws", path: project, name: "project", branch: "main" }],
  });
  activate(host.orca);
  expect(await host.request("project.evolution", { project })).toEqual({
    kind: "evolution",
    trigger: { kind: "on-demand" },
    autonomy: 2,
    waiting: null,
  });
  const folder = join(project, ".oxolotl/evolution/proposals");
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, "rule.md"), "Change the rule.");
  expect(await host.request("coach.launch", { project })).toMatchObject({
    kind: "error",
    cause: expect.stringContaining("proposals/rule.md waits for your answer"),
  });
  expect(await host.request("project.evolution", { project })).toMatchObject({
    waiting: ".oxolotl/evolution/proposals/rule.md",
  });
});

describe("coach.launch settings", () => {
  it.each([
    [
      { coachAgent: "codex", coachModel: "custom", coachEffort: "high" },
      { agent: "codex", model: "custom", effort: "high" },
    ],
    [
      {
        agent: "claude",
        claudeModel: "default",
        claudeEffort: "low",
        coachModel: " ",
      },
      { agent: "claude", model: "default", effort: "low" },
    ],
  ] as const)("selects the coach with %j", async (settings, expected) => {
    const { host, startCoach } = coachWorker(settings);
    await host.request("coach.launch", { project });
    expect(startCoach).toHaveBeenCalledWith(expected);
  });
  it.each([
    [
      { coachAgent: "other" },
      {
        fault: "unknown-agent",
        setting: "coachAgent",
        value: "other",
        known: ["claude", "codex", "agy"],
      },
    ],
    [
      { agent: "other" },
      {
        fault: "unknown-agent",
        setting: "agent",
        value: "other",
        known: ["claude", "codex", "agy"],
      },
    ],
    [{ coachEffort: 1 }, { fault: "not-text", setting: "coachEffort" }],
    [
      { coachEffort: "high" },
      {
        fault: "effort-without-model",
        effort: "coachEffort",
        model: "coachModel",
      },
    ],
  ])("refuses %j before starting the coach", async (settings, fault) => {
    const { host, startCoach } = coachWorker(settings);
    expect(await host.request("coach.launch", { project })).toEqual({
      kind: "setting",
      fault,
    });
    expect(startCoach).not.toHaveBeenCalled();
  });
});

function coachWorker(settings: Record<string, unknown>) {
  const host = fakeOrcaHost({
    settings,
    workspaces: [{ id: "ws", path: project, name: "project", branch: "main" }],
  });
  const startCoach = vi.fn(async () => ({ terminal: "coach" }));
  handleEvolution(host.views, {
    runnerOf: () => ({ ...recording(project).runner, defaultAgent: "claude" }),
    evolutionOf: async () => ({
      startCoach,
      coachStatus: async () => {
        throw new Error("Unexpected coach status request");
      },
    }),
    unreadable: (error): error is Error => error instanceof Error,
  });
  return { host, startCoach };
}
