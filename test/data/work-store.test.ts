import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RunCheckoutError } from "../../src/data/run-checkouts.contract/index.ts";
import {
  type NewItem,
  RecordPlaceError,
  RecordValueError,
  WorkStoreError,
} from "../../src/data/work-store.contract/index.ts";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import { untouched } from "../logic/run-stubs.ts";

describe("createMarkdownWorkStore", () => {
  it.each([
    "",
    ".",
    "/abs",
    "..",
    "../x",
    "a/../../x",
    "plan/",
    "./plan",
    "a//b",
  ])("rejects the work store folder %j", (workDir) => {
    expect(() =>
      createMarkdownWorkStore({
        projectDir: "/project",
        workDir,
        checkouts: untouched.checkouts,
      }),
    ).toThrow(WorkStoreError);
  });

  it("accepts a relative folder", () => {
    expect(() =>
      createMarkdownWorkStore({
        projectDir: "/project",
        workDir: "plan/work",
        checkouts: untouched.checkouts,
      }),
    ).not.toThrow();
  });
});

describe("add", () => {
  let projectDir: string;
  const store = () =>
    createMarkdownWorkStore({
      projectDir,
      workDir: "reqs",
      checkouts: untouched.checkouts,
    });
  const story: NewItem = {
    type: "story",
    name: "010-login",
    parent: null,
    title: "Login",
    body: [],
    refs: [],
    blockedBy: [],
    disposition: null,
  };

  beforeEach(async () => {
    projectDir = await mkdtemp(join(tmpdir(), "oxolotl-store-"));
    await mkdir(join(projectDir, "reqs"));
    await writeFile(
      join(projectDir, "reqs/release-1.md"),
      "---\ntype: epic\n---\n# Release 1\n",
    );
  });

  afterEach(async () => {
    await rm(projectDir, { recursive: true, force: true });
  });

  it("writes a story below its parent and lists it there", async () => {
    const id = await store().add({ ...story, parent: "release-1" });

    expect(id).toBe("release-1/010-login");
    expect(await store().list()).toContainEqual(
      expect.objectContaining({ id, parent: "release-1", title: "Login" }),
    );
  });

  it("writes a bug into bugs/ of its parent", async () => {
    const id = await store().add({
      ...story,
      type: "bug",
      parent: "release-1",
    });

    expect(id).toBe("release-1/bugs/010-login");
  });

  it("writes a debt with state open that debts lists", async () => {
    const id = await store().add({
      type: "debt",
      name: "slow",
      title: "Slow",
      body: [],
      refs: [],
      trigger: ["review"],
      paths: [],
      area: "code",
      size: null,
    });

    expect(await store().debts()).toEqual([
      expect.objectContaining({ id, state: "open", trigger: ["review"] }),
    ]);
  });

  it.each([
    ["list lines", "paths:\n  - \"src/{a,b}.ts\"\n  - 'docs/**'"],
    ["an inline list", "paths: [\"src/{a,b}.ts\", 'docs/**']"],
  ])(
    "reads quoted paths of a debt in %s without their quotes",
    async (_, paths) => {
      await mkdir(join(projectDir, "reqs/debt"));
      await writeFile(
        join(projectDir, "reqs/debt/slow.md"),
        `---\ntrigger: [read]\n${paths}\nstate: "open"\n---\n# Slow\n`,
      );

      expect(await store().debts()).toEqual([
        expect.objectContaining({
          paths: ["src/{a,b}.ts", "docs/**"],
          state: "open",
        }),
      ]);
    },
  );

  it.each([
    ["a missing parent", { parent: "release-2" }],
    ["a name with a slash", { name: "a/b" }],
    ["a name with a leading dot", { name: ".hidden" }],
  ])("refuses %s with RecordPlaceError", async (_, change) => {
    await expect(store().add({ ...story, ...change })).rejects.toThrow(
      RecordPlaceError,
    );
    expect(await readdir(join(projectDir, "reqs"))).toEqual(["release-1.md"]);
  });

  it("refuses a taken id with RecordPlaceError", async () => {
    await store().add(story);

    await expect(store().add(story)).rejects.toThrow(RecordPlaceError);
  });

  it.each([
    ["a title that spans lines", { title: "a\nb" }],
    ["an empty title", { title: "" }],
    ["a ref with a comma", { refs: ["a,b"] }],
    ["a blocker with a bracket", { blockedBy: ["a]"] }],
  ])("refuses %s with RecordValueError", async (_, change) => {
    await expect(store().add({ ...story, ...change })).rejects.toThrow(
      RecordValueError,
    );
    expect(await readdir(join(projectDir, "reqs"))).toEqual(["release-1.md"]);
  });
});

describe("location and watch", () => {
  let projectDir: string;
  const store = () =>
    createMarkdownWorkStore({
      projectDir,
      workDir: "reqs",
      checkouts: untouched.checkouts,
    });

  beforeEach(async () => {
    projectDir = await mkdtemp(join(tmpdir(), "oxo-store-"));
    await mkdir(join(projectDir, "reqs/debt"), { recursive: true });
    await writeFile(
      join(projectDir, "reqs/010-login.md"),
      "---\ntype: story\n---\n# Login\n\n- [ ] works\n",
    );
    await writeFile(
      join(projectDir, "reqs/debt/slow.md"),
      "---\ntrigger: [plan]\nstate: open\n---\n# Slow\n",
    );
  });
  afterEach(() => rm(projectDir, { recursive: true, force: true }));

  it("locates a work item and a debt at their files, relative to the project folder", async () => {
    const [item] = await store().list();
    const [debt] = await store().debts();
    expect(item?.location).toBe("reqs/010-login.md");
    expect(debt?.location).toBe("reqs/debt/slow.md");
  });

  it("tells of a changed record until the watch ends", async () => {
    const changed = vi.fn();
    const stop = store().watch({ changed, gone: () => {} });
    await writeFile(join(projectDir, "reqs/010-login.md"), "# Renamed\n");
    await vi.waitFor(() => expect(changed).toHaveBeenCalled(), {
      timeout: 3000,
    });
    stop();
    stop();
    changed.mockClear();
    await writeFile(join(projectDir, "reqs/020-new.md"), "# New\n");
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(changed).not.toHaveBeenCalled();
  });

  it("refuses to watch a store whose folder is missing", async () => {
    await rm(join(projectDir, "reqs"), { recursive: true });
    expect(() => store().watch({ changed: () => {}, gone: () => {} })).toThrow(
      new WorkStoreError(
        `The work store folder ${join(projectDir, "reqs")} does not exist.`,
      ),
    );
  });
});

describe("history", () => {
  const calls: unknown[] = [];
  const store = (refusal: Error | null = null) =>
    createMarkdownWorkStore({
      projectDir: "/project",
      workDir: "plan/work",
      checkouts: {
        uncommitted: async (files) => {
          if (refusal) throw refusal;
          calls.push({ uncommitted: files });
          return files.slice(1);
        },
        commit: async (folder, files, message) => {
          if (refusal) throw refusal;
          calls.push({ commit: { folder, files, message } });
        },
        fileAt: async () => {
          throw new Error("the history tests read no earlier commit");
        },
      },
    });

  beforeEach(() => {
    calls.length = 0;
  });

  it("asks the checkout about the files of the records and returns their locations", async () => {
    expect(
      await store().uncommitted(["010-login", "debt/slow", "todos/a"]),
    ).toEqual(["plan/work/debt/slow.md", "plan/work/todos/a.md"]);
    expect(calls).toEqual([
      {
        uncommitted: [
          "plan/work/010-login.md",
          "plan/work/debt/slow.md",
          "plan/work/todos/a.md",
        ],
      },
    ]);
  });

  it("commits the files of the records in the project folder", async () => {
    await store().commit(["010-login", "debt/slow"], "Require review");
    expect(calls).toEqual([
      {
        commit: {
          folder: "/project",
          files: ["plan/work/010-login.md", "plan/work/debt/slow.md"],
          message: "Require review",
        },
      },
    ]);
  });

  it("reports what the repository refuses as a WorkStoreError with its reason", async () => {
    const refusal = new RunCheckoutError("Not a git repository. Run git init.");
    await expect(store(refusal).uncommitted(["010-login"])).rejects.toThrow(
      new WorkStoreError("Not a git repository. Run git init."),
    );
    await expect(store(refusal).commit(["010-login"], "m")).rejects.toThrow(
      WorkStoreError,
    );
  });
});
