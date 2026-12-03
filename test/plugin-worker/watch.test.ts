import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import activate from "../../src/host/plugin-worker/main.ts";
import type {
  WorkList,
  WorkWatch,
} from "../../src/host/plugin-worker.contract/index.ts";
import { gitProject, removeProject } from "../cli/project.ts";
import { type FakeOrcaHost, fakeOrcaHost } from "../fake-orca-host/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";

// The worker watches the work store of a fixture project and posts `work.changed` to the editor,
// which then asks `work.list` again.

const story = "reqs/release-1/010-alpha/010-open.md";

let dir: string;
beforeEach(async () => {
  dir = await gitProject("basic");
});
afterEach(() => removeProject(dir));

function workerOn(): FakeOrcaHost {
  const host = fakeOrcaHost();
  activate(host.orca);
  return host;
}

async function watching(host: FakeOrcaHost): Promise<string> {
  const answer = (await host.request("work.watch", {
    project: dir,
  })) as WorkWatch;
  if (answer.kind !== "watching") throw new Error(JSON.stringify(answer));
  expect(answer.project).toBe(dir);
  return answer.watchId;
}

function changes(host: FakeOrcaHost) {
  return host.posts.filter((post) => post.event === "work.changed");
}

/** Waits for the first message about the change, then for the burst to stay quiet. */
async function changed(host: FakeOrcaHost): Promise<void> {
  await vi.waitFor(() => expect(changes(host)).not.toEqual([]), {
    timeout: 3000,
  });
  await new Promise((resolve) => setTimeout(resolve, 300));
}

async function list(host: FakeOrcaHost) {
  const answer = (await host.request("work.list", {
    project: dir,
  })) as WorkList;
  if (answer.kind !== "content") throw new Error(JSON.stringify(answer));
  return answer.items;
}

async function retitle(file: string, title: string): Promise<void> {
  const path = join(dir, file);
  const text = await readFile(path, "utf8");
  await writeFile(path, text.replace(/^# .*$/m, `# ${title}`));
}

function git(...args: string[]): void {
  execFileSync(
    "git",
    ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args],
    { cwd: dir },
  );
}

describe("project.focused", () => {
  it("names the focused workspace's project folder", async () => {
    const host = fakeOrcaHost({
      workspaces: [{ id: "ws", path: dir, name: "ws", branch: "main" }],
      focused: { workspaceId: "ws", branch: "main", displayName: "ws" },
    });
    activate(host.orca);

    expect(await host.request("project.focused", {})).toEqual({
      kind: "focused",
      project: dir,
      workspace: "ws",
    });
  });

  it("says that no workspace is focused", async () => {
    expect(await workerOn().request("project.focused", {})).toEqual({
      kind: "no-workspace",
      problem: { problem: "none-focused" },
    });
  });
});

describe("work.watch", () => {
  it("tells the editor once a saved story changed, and work.list names its new title", async () => {
    const host = workerOn();
    await watching(host);

    await retitle(story, "Renamed story");
    await changed(host);

    expect(changes(host)).toEqual([
      { event: "work.changed", payload: { project: dir } },
    ]);
    const items = await list(host);
    expect(
      items.find((i) => i.id === "release-1/010-alpha/010-open")?.title,
    ).toBe("Renamed story");
  });

  it("tells the editor of a new and of a deleted file", async () => {
    const host = workerOn();
    await watching(host);

    await writeFile(
      join(dir, "reqs/release-1/020-beta/020-new.md"),
      "---\ntype: story\n---\n# New story\n\n## Acceptance criteria\n- [ ] done\n",
    );
    await changed(host);
    expect((await list(host)).map((i) => i.id)).toContain(
      "release-1/020-beta/020-new",
    );

    host.posts.length = 0;
    await rm(join(dir, story));
    await changed(host);
    expect((await list(host)).map((i) => i.id)).not.toContain(
      "release-1/010-alpha/010-open",
    );
  });

  it("tells the editor once after a branch switch, and work.list shows the new branch", async () => {
    git("add", ".");
    git("commit", "--quiet", "-m", "base");
    git("checkout", "--quiet", "-b", "other");
    await rm(join(dir, "reqs/release-1/020-beta"), { recursive: true });
    await rm(join(dir, "reqs/release-1/020-beta.md"));
    for (const id of ["020-built", "030-verified", "040-unmet"])
      await retitle(`reqs/release-1/010-alpha/${id}.md`, `Other ${id}`);
    git("commit", "--quiet", "-am", "other");
    git("checkout", "--quiet", "-");
    const host = workerOn();
    await watching(host);

    git("checkout", "--quiet", "other");
    await changed(host);

    expect(changes(host)).toHaveLength(1);
    const items = await list(host);
    expect(items.map((i) => i.id)).not.toContain("release-1/020-beta");
    expect(
      items.find((i) => i.id === "release-1/010-alpha/030-verified")?.title,
    ).toBe("Other 030-verified");
  });

  it("keeps the watch it renews, and a restarted worker names a new one", async () => {
    const host = workerOn();
    const first = await watching(host);

    expect(await watching(host)).toBe(first);
    const restarted = host.restart();
    activate(restarted.orca);
    expect(await watching(restarted)).not.toBe(first);
  });

  it("follows the folder that work in the ProjectContext names once the watch is renewed", async () => {
    const host = workerOn();
    const first = await watching(host);
    await mkdir(join(dir, "plan"));
    await writeContextFile(dir, settingsJson({ work: "plan/" }));

    expect(await watching(host)).not.toBe(first);
    await writeFile(join(dir, "plan/note.md"), "# Note\n");
    await changed(host);
    expect(changes(host)).toEqual([
      { event: "work.changed", payload: { project: dir } },
    ]);
  });

  it("tells of a change to the ProjectContext file", async () => {
    const host = workerOn();
    await watching(host);
    await writeContextFile(dir, settingsJson({ language: "de" }));
    await changed(host);
    expect(changes(host)).toEqual([
      { event: "work.changed", payload: { project: dir } },
    ]);
  });

  it("tells of a change to a pipeline file, once the watch is renewed after its folder appeared", async () => {
    await rm(join(dir, ".oxolotl/pipelines"), { recursive: true });
    const host = workerOn();
    const first = await watching(host);
    await mkdir(join(dir, ".oxolotl/pipelines"), { recursive: true });
    expect(await watching(host)).not.toBe(first);

    await writeFile(join(dir, ".oxolotl/pipelines/lean.json"), "{}\n");
    await changed(host);
    expect(changes(host)).toEqual([
      { event: "work.changed", payload: { project: dir } },
    ]);
  });

  it("ignores other files next to the settings", async () => {
    const host = workerOn();
    await mkdir(join(dir, ".oxolotl/pipelines"), { recursive: true });
    await watching(host);
    await writeFile(join(dir, "notes.txt"), "x\n");
    await writeFile(join(dir, ".oxolotl/pipelines/lean.txt"), "x\n");
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(changes(host)).toEqual([]);
  });

  it("cannot watch a missing work store and says why, until the folder exists", async () => {
    await rm(join(dir, "reqs"), { recursive: true });
    const host = workerOn();

    const answer = (await host.request("work.watch", {
      project: dir,
    })) as WorkWatch;
    expect(answer).toEqual({
      kind: "unwatched",
      project: dir,
      cause: `The work store folder ${join(dir, "reqs")} does not exist.`,
    });

    await mkdir(join(dir, "reqs"));
    await watching(host);
  });
});
