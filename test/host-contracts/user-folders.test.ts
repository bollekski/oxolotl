import { execFileSync } from "node:child_process";
import {
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFileUiState } from "../../src/host/ui-state.json/index.ts";
import { UserSettingsError } from "../../src/host/user-settings.contract/index.ts";
import {
  createFileUserSettings,
  createRunSettings,
} from "../../src/host/user-settings.json/index.ts";

// Story portable-views/040: without a host's own storage, UI state lives per project folder in the
// user's state folder and settings in one file of the user's config folder (feature
// portable-views, "Decisions"); nothing goes into the project's repository.

let home: string;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), "oxolotl-home-"));
});
afterEach(() => rm(home, { recursive: true, force: true }));

const linux = (env: Record<string, string> = {}) => ({
  platform: "linux",
  home,
  env,
});

const project = "/work/shop";

describe("UI state in files", () => {
  it("keeps a value per project folder in ~/.local/state/oxolotl/ across a restart", async () => {
    await createFileUiState(linux()).set(project, "map.settings", {
      level: "release-1",
    });

    const restarted = createFileUiState(linux());
    expect(await restarted.get(project, "map.settings")).toEqual({
      level: "release-1",
    });
    expect(await restarted.get(project, "sessions")).toBeNull();
    expect(await restarted.get("/work/other", "map.settings")).toBeNull();
    const files = await readdir(join(home, ".local", "state", "oxolotl"));
    expect(files).toEqual([expect.stringMatching(/^shop-[0-9a-f]{16}\.json$/)]);
  });

  it("keeps every entry of concurrent changes of one project", async () => {
    const first = createFileUiState(linux());
    const second = createFileUiState(linux());
    await Promise.all([
      first.set(project, "runs", [1]),
      second.set(project, "sessions", [2]),
    ]);
    const restarted = createFileUiState(linux());
    expect([
      await restarted.get(project, "runs"),
      await restarted.get(project, "sessions"),
    ]).toEqual([[1], [2]]);
  });

  it("keeps a JSON entry named __proto__", async () => {
    await createFileUiState(linux()).set(project, "__proto__", { value: 1 });

    expect(await createFileUiState(linux()).get(project, "__proto__")).toEqual({
      value: 1,
    });
  });

  it("follows XDG_STATE_HOME", async () => {
    const xdg = join(home, "xdg-state");
    await createFileUiState(linux({ XDG_STATE_HOME: xdg })).set(
      project,
      "runs",
      [],
    );
    expect(await readdir(join(xdg, "oxolotl"))).toHaveLength(1);
  });

  it("names the file of an unusable state", async () => {
    const state = createFileUiState(linux());
    await state.set(project, "runs", []);
    const [file] = await readdir(join(home, ".local", "state", "oxolotl"));
    const path = join(home, ".local", "state", "oxolotl", file as string);
    await writeFile(path, "[]");
    await expect(state.get(project, "runs")).rejects.toThrow(
      `The UI state in ${path} is unusable`,
    );
  });
});

describe("user settings in a file", () => {
  const settingsFolder = () => join(home, ".config", "oxolotl");

  it("reads ~/.config/oxolotl/settings.json, also after a restart, and nothing while it is missing", async () => {
    expect(await createFileUserSettings(linux()).get("agent")).toBeUndefined();

    await mkdir(settingsFolder(), { recursive: true });
    await writeFile(
      join(settingsFolder(), "settings.json"),
      JSON.stringify({ agent: "codex", codexModel: "gpt-5" }),
    );

    const restarted = createFileUserSettings(linux());
    expect(await restarted.get("agent")).toBe("codex");
    expect(await restarted.get("claudeModel")).toBeUndefined();
  });

  it("creates the file and merges changes with entries edited outside the window", async () => {
    const settings = createFileUserSettings(linux());
    await settings.update({ operatorAgent: "codex" });
    expect(await settings.get("operatorAgent")).toBe("codex");
    await writeFile(
      settings.file,
      '{"other":{"keep":true},"coachModel":"old"}',
    );
    await settings.update({ coachModel: "new" });
    expect(JSON.parse(await readFile(settings.file, "utf8"))).toEqual({
      other: { keep: true },
      coachModel: "new",
    });
  });

  it("saves past the leftover of a crashed save and keeps a linked file a link", async () => {
    const settings = createFileUserSettings(linux());
    const target = join(home, "dotfiles.json");
    await mkdir(settingsFolder(), { recursive: true });
    await writeFile(target, '{"agent":"claude"}');
    await symlink(target, settings.file);
    await writeFile(`${settings.file}.tmp`, "");
    await settings.update({ coachModel: "new" });
    expect((await lstat(settings.file)).isSymbolicLink()).toBe(true);
    expect(JSON.parse(await readFile(target, "utf8"))).toEqual({
      agent: "claude",
      coachModel: "new",
    });
  });

  it.each(["[", "[]", "null"])(
    "leaves unusable settings %s untouched",
    async (source) => {
      const settings = createFileUserSettings(linux());
      await mkdir(settingsFolder(), { recursive: true });
      await writeFile(settings.file, source);
      await expect(settings.update({ coachModel: "new" })).rejects.toThrow(
        "Correct the file",
      );
      expect(await readFile(settings.file, "utf8")).toBe(source);
    },
  );

  it("follows XDG_CONFIG_HOME", async () => {
    const xdg = join(home, "xdg-config");
    await mkdir(join(xdg, "oxolotl"), { recursive: true });
    await writeFile(join(xdg, "oxolotl", "settings.json"), '{"agent":"agy"}');
    expect(
      await createFileUserSettings(linux({ XDG_CONFIG_HOME: xdg })).get(
        "agent",
      ),
    ).toBe("agy");
  });

  it("names the file of unusable settings", async () => {
    await mkdir(settingsFolder(), { recursive: true });
    const file = join(settingsFolder(), "settings.json");
    await writeFile(file, '"codex"');
    const read = createFileUserSettings(linux()).get("agent");
    await expect(read).rejects.toThrow(UserSettingsError);
    await expect(read).rejects.toThrow(`The settings in ${file} are unusable`);
  });

  it("keeps state and settings apart", async () => {
    await createFileUiState(linux()).set(project, "runs", []);
    await expect(
      readFile(join(settingsFolder(), "settings.json")),
    ).rejects.toThrow();
  });
});

describe("run settings", () => {
  let project: string;
  beforeEach(async () => {
    project = join(home, "shop");
    await mkdir(project);
  });

  it("keeps a user's choice across restarts without changing another project or user", async () => {
    const checkout = join(home, "checkout");
    await mkdir(checkout);
    await createRunSettings(linux()).saveWorktree(checkout, false);
    const restarted = createRunSettings(linux());
    expect(await restarted.worktree(checkout)).toBe(false);
    expect(await restarted.worktree(project)).toBe(true);
    expect(
      await createRunSettings({
        ...linux(),
        home: join(home, "other"),
      }).worktree(checkout),
    ).toBe(true);
    expect(await readdir(checkout)).toEqual([]);
  });

  it("holds for every worktree of the project and leaves the repository unchanged", async () => {
    const git = (...args: string[]) =>
      execFileSync("git", ["-C", project, ...args], { encoding: "utf8" });
    git("init", "--quiet");
    git(
      ...["-c", "user.name=Test", "-c", "user.email=test@example.com"],
      ...["commit", "--quiet", "--allow-empty", "-m", "fixture"],
    );
    const linked = join(home, "linked");
    git("worktree", "add", "--quiet", linked);

    const settings = createRunSettings(linux());
    await settings.saveWorktree(linked, false);
    expect(await settings.worktree(project)).toBe(false);
    expect(git("status", "--porcelain")).toBe("");
  });

  it("is the same with and without XDG_CONFIG_HOME, which a host may not see", async () => {
    const terminal = createRunSettings(
      linux({ XDG_CONFIG_HOME: join(home, "xdg") }),
    );
    await createRunSettings(linux()).saveWorktree(project, false);
    expect(await terminal.worktree(project)).toBe(false);
  });

  it.each([
    () => "{",
    ...[null, "false"].map(
      (value) => () => JSON.stringify({ [project]: value }),
    ),
  ])(
    "reports invalid settings (case %#) with the file and repair",
    async (text) => {
      const settings = createRunSettings(linux());
      await settings.saveWorktree(project, false);
      const file = join(home, ".config", "oxolotl", "runs.json");
      await writeFile(file, text());
      await expect(settings.worktree(project)).rejects.toThrow(
        /runs\.json.*Correct the file/,
      );
    },
  );
  it("reports an unreadable file and the next step", async () => {
    await mkdir(join(home, ".config", "oxolotl", "runs.json"), {
      recursive: true,
    });
    await expect(createRunSettings(linux()).worktree(project)).rejects.toThrow(
      /runs\.json.*Check read access/,
    );
  });
});
