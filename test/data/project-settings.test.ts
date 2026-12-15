import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  contextFile,
  formerContextFile,
} from "../../src/cross-cutting/product.model/index.ts";
import { ProjectSettingsError } from "../../src/data/project-settings.contract/index.ts";
import {
  createJsonProjectSettings,
  createJsonProjectSettingsReadOnce,
} from "../../src/data/project-settings.json/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";

const fixture = join(import.meta.dirname, "../fixtures/pipelines");
const settingsOf = (projectDir: string) =>
  createJsonProjectSettings({ projectDir });

describe("context", () => {
  it("reads language, verify and principles", async () => {
    expect(await settingsOf(fixture).context()).toEqual({
      work: "reqs",
      language: "de",
      verify: [
        { label: "test", command: "npm test" },
        { label: "lint", command: "npm run lint" },
      ],
      principles: ["Name things after the domain.", "Fail loud."],
      skills: {},
      tests: null,
    });
  });
});

describe("createJsonProjectSettingsReadOnce", () => {
  it("answers context, scale and stage settings from one reading of the file", async () => {
    const project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
    try {
      const path = join(project, contextFile);
      await writeContextFile(project, settingsJson({ size: "S", stages: [1] }));
      const settings = createJsonProjectSettingsReadOnce({
        projectDir: project,
      });
      expect((await settings.scale()).size).toBe("S");
      await writeFile(path, settingsJson({ size: "L", stages: [2] }));
      expect((await settings.scale()).size).toBe("S");
      expect((await settings.stageSettings()).stages).toEqual([1]);
      expect(
        (await createJsonProjectSettings({ projectDir: project }).scale()).size,
      ).toBe("L");
    } finally {
      await rm(project, { recursive: true, force: true });
    }
  });
});

describe("pipelines", () => {
  it("names the path and the reason of invalid JSON and asks to fix the file", async () => {
    const project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
    try {
      const path = join(project, ".oxolotl/pipelines/broken.json");
      await mkdir(join(project, ".oxolotl/pipelines"), { recursive: true });
      await writeFile(path, '{"roles": ');
      const read = settingsOf(project).pipelines();
      await expect(read).rejects.toThrow(ProjectSettingsError);
      await expect(read).rejects.toThrow(`${path}: invalid JSON: `);
      await expect(read).rejects.toThrow(/\. Fix the file\.$/);
    } finally {
      await rm(project, { recursive: true, force: true });
    }
  });

  it("reads every pipeline file, ordered by name", async () => {
    const pipelines = await settingsOf(fixture).pipelines();
    expect(pipelines.map((pipeline) => pipeline.name)).toEqual([
      "default",
      "unknown-names",
      "wrong-kind",
    ]);
  });

  it("reads coordinator, steps and fix as the file states them", async () => {
    const [pipeline] = await settingsOf(fixture).pipelines();
    expect(pipeline).toEqual({
      name: "default",
      file: ".oxolotl/pipelines/default.json",
      coordinator: { agent: null, model: null, effort: null },
      steps: [
        { step: "build", deps: [] },
        { step: "review", deps: ["build"] },
      ],
      fix: { step: "fix", rounds: 1 },
      merge: "human",
    });
  });

  it("rejects a pipeline file with roles and explains the migration", async () => {
    const project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
    try {
      await mkdir(join(project, ".oxolotl/pipelines"), { recursive: true });
      await writeFile(
        join(project, ".oxolotl/pipelines/old.json"),
        JSON.stringify({
          roles: { builder: {} },
          steps: [{ id: "build", kind: "build", role: "builder", brief: "b" }],
          fix: { role: "builder", brief: "f", rounds: 1 },
        }),
      );
      const read = settingsOf(project).pipelines();
      await expect(read).rejects.toThrow(ProjectSettingsError);
      await expect(read).rejects.toThrow(/roles is gone/);
      await expect(read).rejects.toThrow(/\.oxolotl\/steps\/<id>\.md/);
    } finally {
      await rm(project, { recursive: true, force: true });
    }
  });
});

describe("steps", () => {
  it("reads every step file, ordered by id", async () => {
    const steps = await settingsOf(fixture).steps();
    expect(steps.map((step) => step.id)).toEqual(["build", "fix", "review"]);
  });

  it("reads kind, setup and brief of a step file", async () => {
    const steps = await settingsOf(fixture).steps();
    expect(steps.find((step) => step.id === "build")).toEqual({
      id: "build",
      file: ".oxolotl/steps/build.md",
      kind: "build",
      purpose: null,
      agent: "builder-agent",
      model: "large",
      effort: "high",
      brief: "Build {story}.",
    });
    expect(steps.find((step) => step.id === "review")).toMatchObject({
      kind: "verify",
      purpose: "review",
      agent: null,
      model: "small",
      effort: null,
    });
  });

  describe("in a project", () => {
    let project: string;
    beforeEach(async () => {
      project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
      await mkdir(join(project, ".oxolotl/steps"), { recursive: true });
    });
    afterEach(async () => {
      await rm(project, { recursive: true, force: true });
    });

    it("has no step without files", async () => {
      await rm(join(project, ".oxolotl"), { recursive: true });
      expect(await settingsOf(project).steps()).toEqual([]);
    });

    it.each([
      ["no frontmatter", "Build it.", /no frontmatter/],
      ["an unknown kind", "---\nkind: review\n---\nb", /kind is/],
      ["no kind", "---\nagent: a\n---\nb", /kind is/],
      ["an unknown key", "---\nkind: build\ncolor: red\n---\nb", /color/],
      [
        "an unknown purpose",
        "---\nkind: verify\npurpose: audit\n---\nb",
        /bad\.md: purpose is "audit"; write one of cut, story, bug, verify, review, fix, or/,
      ],
      [
        "a purpose no step starts without a user",
        "---\nkind: verify\npurpose: stage-1\n---\nb",
        /purpose is "stage-1"; write one of cut, story/,
      ],
      ["an empty brief", "---\nkind: build\n---\n\n", /brief/],
    ])("rejects a step file with %s", async (_, source, key) => {
      await writeFile(join(project, ".oxolotl/steps/bad.md"), source);
      const read = settingsOf(project).steps();
      await expect(read).rejects.toThrow(ProjectSettingsError);
      await expect(read).rejects.toThrow(key);
    });
  });
});

describe("a project without files", () => {
  let project: string;
  beforeEach(async () => {
    project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
  });
  afterEach(async () => {
    await rm(project, { recursive: true, force: true });
  });

  it("refuses the context without the file and says to run init, and has no pipeline", async () => {
    const settings = settingsOf(project);
    const read = settings.context();
    await expect(read).rejects.toThrow(ProjectSettingsError);
    await expect(read).rejects.toThrow(
      `${join(contextFile)} is missing. Run init`,
    );
    expect(await settings.pipelines()).toEqual([]);
  });

  it("refuses the context while a file lies at the former place, naming the move", async () => {
    await writeContextFile(project, settingsJson());
    await writeFile(join(project, formerContextFile), settingsJson());
    const read = settingsOf(project).context();
    await expect(read).rejects.toThrow(ProjectSettingsError);
    await expect(read).rejects.toThrow(
      `git mv ${formerContextFile} ${contextFile}`,
    );
  });

  it("reads a complete file without language as one without a language", async () => {
    await writeContextFile(project, settingsJson());
    expect(await settingsOf(project).context()).toEqual({
      work: "reqs",
      language: null,
      verify: [],
      principles: [],
      skills: {},
      tests: null,
    });
  });

  it("reads the test globs in the order of the file", async () => {
    await writeContextFile(
      project,
      settingsJson({ tests: ["test/**", "src/**/*.test.ts"] }),
    );
    expect((await settingsOf(project).context()).tests).toEqual([
      "test/**",
      "src/**/*.test.ts",
    ]);
  });

  it("uses the local reqs folder when the work selection is absent", async () => {
    await writeContextFile(project, settingsJson({ work: undefined }));
    expect((await settingsOf(project).context()).work).toBe("reqs");
  });

  it.each([
    [settingsJson({ verify: ["npm test"] }), /verify/],
    [settingsJson({ principles: "Fail loud." }), /principles/],
    [settingsJson({ language: 3 }), /language/],
    [
      settingsJson({ tests: "test/**" }),
      /tests is "test\/\*\*"; write a list of texts/,
    ],
    [settingsJson({ tests: ["test/**", 3] }), /tests is \["test\/\*\*",3\]/],
    [
      settingsJson({ skills: { story: "tdd", audit: "x" } }),
      /unknown purposes audit/,
    ],
    ...["verify", "principles", "skills"].map((key) => [
      settingsJson({ [key]: undefined }),
      new RegExp(`${key} is missing`),
    ]),
    ['{"work": 3}', /work is 3\./],
    ['{"work": "../elsewhere"}', /work is "\.\.\/elsewhere"\./],
    ["[]", /no mapping/],
    ['{"language": "de",}', /invalid JSON/],
  ] as [string, RegExp][])("rejects the context %j", async (source, key) => {
    await writeContextFile(project, source);
    const read = settingsOf(project).context();
    await expect(read).rejects.toThrow(ProjectSettingsError);
    await expect(read).rejects.toThrow(key);
  });

  const valid = {
    steps: [{ step: "build" }, { step: "verify", deps: ["build"] }],
    fix: { step: "fix", rounds: 2 },
    merge: "human",
  };

  it("reads a pipeline file without fix as one without fix rounds", async () => {
    await mkdir(join(project, ".oxolotl/pipelines"), { recursive: true });
    await writeFile(
      join(project, ".oxolotl/pipelines/lean.json"),
      JSON.stringify({ steps: valid.steps, merge: valid.merge }),
    );
    const [read] = await settingsOf(project).pipelines();
    expect(read?.fix).toBeNull();
  });

  it.each([
    ["steps", { ...valid, steps: [] }, /steps/],
    ["fix", { ...valid, fix: "fix" }, /fix/],
    ["step id", { ...valid, steps: [{ deps: [] }] }, /steps\[0\]\.step/],
    ["rounds", { ...valid, fix: { step: "fix", rounds: -1 } }, /fix\.rounds/],
    ["merge", { ...valid, merge: "maybe" }, /merge is "maybe"/],
    ["gates", { ...valid, gates: { low: { merge: "auto" } } }, /gates is gone/],
    [
      "coordinator",
      { ...valid, coordinator: { agent: 3 } },
      /coordinator\.agent/,
    ],
  ])("rejects a pipeline file with a broken %s", async (_, pipeline, key) => {
    await mkdir(join(project, ".oxolotl/pipelines"), { recursive: true });
    await writeFile(
      join(project, ".oxolotl/pipelines/broken.json"),
      JSON.stringify(pipeline),
    );
    const read = settingsOf(project).pipelines();
    await expect(read).rejects.toThrow(ProjectSettingsError);
    await expect(read).rejects.toThrow(key);
  });
});

describe("evolution", () => {
  it("reads no candidate, no proposal and no history line without the folder", async () => {
    expect(await settingsOf(fixture).evolution()).toEqual({
      candidates: [],
      proposals: [],
      history: { file: ".oxolotl/evolution/history.md", lines: [] },
      rounds: { file: ".oxolotl/evolution/rounds.md", lines: [] },
      coachBrief: null,
    });
  });

  it("refuses a proposal whose frontmatter holds a line without a key", async () => {
    const project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
    try {
      const folder = join(project, ".oxolotl/evolution/proposals");
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, "build.md"), "---\none in three\n---\n");
      await expect(settingsOf(project).evolution()).rejects.toThrow(
        /proposals[\\/]build\.md: the frontmatter line "one in three" is no line <key>: <value>/,
      );
    } finally {
      await rm(project, { recursive: true, force: true });
    }
  });

  it("reads candidates as step files, the proposals and the history lines", async () => {
    const project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
    try {
      const folder = join(project, ".oxolotl/evolution");
      await mkdir(join(folder, "steps"), { recursive: true });
      await mkdir(join(folder, "proposals"), { recursive: true });
      await writeFile(
        join(folder, "steps/verify.md"),
        "---\nkind: verify\nmodel: opus\n---\n\nCheck the build.\n",
      );
      await writeFile(
        join(folder, "proposals/verify.md"),
        "---\nshare: 3\ncanary: 2026-12-07\n---\n\n# Proposal\n",
      );
      await writeFile(join(folder, "proposals/rules.md"), "# Proposal\n");
      await writeFile(join(folder, "proposals/notes.txt"), "no proposal\n");
      await writeFile(join(folder, "coach.md"), "# Coach\n");
      await writeFile(
        join(folder, "history.md"),
        "2026-12-06 verify rejected one item only\n",
      );
      await writeFile(
        join(folder, "rounds.md"),
        "target: fix rounds per item 0.5 or less\n",
      );
      expect(await settingsOf(project).evolution()).toEqual({
        candidates: [
          {
            id: "verify",
            file: ".oxolotl/evolution/steps/verify.md",
            kind: "verify",
            purpose: null,
            agent: null,
            model: "opus",
            effort: null,
            brief: "Check the build.",
          },
        ],
        proposals: [
          {
            file: ".oxolotl/evolution/proposals/rules.md",
            name: "rules",
            frontmatter: {},
          },
          {
            file: ".oxolotl/evolution/proposals/verify.md",
            name: "verify",
            frontmatter: { share: "3", canary: "2026-12-07" },
          },
        ],
        history: {
          file: ".oxolotl/evolution/history.md",
          lines: ["2026-12-06 verify rejected one item only", ""],
        },
        rounds: {
          file: ".oxolotl/evolution/rounds.md",
          lines: ["target: fix rounds per item 0.5 or less", ""],
        },
        coachBrief: "# Coach\n",
      });
    } finally {
      await rm(project, { recursive: true, force: true });
    }
  });
});

describe("the setting evolution", () => {
  it.each([[undefined], ["after-run"], [{ threshold: 4 }]])(
    "hands %j over as written, with the file",
    async (evolution) => {
      const project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
      try {
        await writeContextFile(project, settingsJson({ evolution }));
        expect(await settingsOf(project).evolutionSetting()).toEqual({
          file: ".oxolotl/oxolotl.json",
          value: evolution,
        });
      } finally {
        await rm(project, { recursive: true, force: true });
      }
    },
  );
});

describe("the setting autonomy", () => {
  it.each([[undefined], [3], ["often"]])(
    "hands %j over as written, with the file",
    async (autonomy) => {
      const project = await mkdtemp(join(tmpdir(), "oxolotl-settings-"));
      try {
        await writeContextFile(project, settingsJson({ autonomy }));
        expect(await settingsOf(project).autonomySetting()).toEqual({
          file: ".oxolotl/oxolotl.json",
          value: autonomy,
        });
      } finally {
        await rm(project, { recursive: true, force: true });
      }
    },
  );
});
