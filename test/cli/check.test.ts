import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { invokeCli, invokeJson } from "./invoke.ts";
import { cli, fixtureProjects, gitProject, removeProject } from "./project.ts";

const project = fixtureProjects("basic", "broken", "warned", "pipelines");

function check(fixture: string, ...options: string[]) {
  return checkIn(project(fixture), ...options);
}

async function checkIn(cwd: string, ...options: string[]) {
  const { stdout, exitCode } = await invokeCli(cwd, ["check", ...options]);
  return { stdout, exitCode };
}

type Finding = { severity: string; rule: string; id: string; location: string };

async function findings(fixture: string): Promise<Finding[]> {
  return JSON.parse((await check(fixture, "--json")).stdout).findings;
}

describe("check --json", () => {
  it("matches the snapshot of schema version 2", async () => {
    await expect((await check("broken", "--json")).stdout).toMatchFileSnapshot(
      "__snapshots__/check.broken.json",
    );
  });

  it("reports unknown item pipelines ordered by id, also with an unsupported settings version", async () => {
    const dir = await gitProject("basic");
    try {
      for (const id of ["release-1/010-alpha/010-open", "debt/flaky-parser"])
        await invokeJson(dir, ["set", id, "pipeline", "gone"]);
      await writeContextFile(dir, settingsJson({ schemaVersion: 2 }));
      const result = await checkIn(dir, "--json");
      expect(result.exitCode).toBe(1);
      expect(
        JSON.parse(result.stdout).findings.map(
          ({ rule, id }: Finding) => `${rule} ${id}`,
        ),
      ).toEqual([
        "unknown-item-pipeline debt/flaky-parser",
        "unknown-item-pipeline release-1/010-alpha/010-open",
        "project-settings-schema-version .oxolotl/oxolotl.json",
      ]);
    } finally {
      await removeProject(dir);
    }
  });

  it("reports files with a leading dash before reading their contents", async () => {
    const dir = await gitProject("basic");
    try {
      await writeFile(join(dir, "reqs/-login.md"), "");
      await mkdir(join(dir, "reqs/-login"));
      await writeFile(join(dir, "reqs/-login/child.md"), "");
      await writeFile(join(dir, "reqs/debt/-slow.md"), "");
      await mkdir(join(dir, "reqs/todos"), { recursive: true });
      await writeFile(join(dir, "reqs/todos/-later.md"), "");
      const result = await checkIn(dir, "--json");
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stdout).findings).toEqual(
        ["-login", "-login/child", "debt/-slow", "todos/-later"].map((id) => ({
          severity: "error",
          rule: "invalid-record",
          id,
          location: `reqs/${id}.md`,
          message: expect.stringContaining("leading dash"),
        })),
      );
    } finally {
      await removeProject(dir);
    }
  });

  it("reports a local item below a parent of a type that takes no such child", async () => {
    const dir = await gitProject("basic");
    try {
      const story = "---\ntype: story\n---\n# A story\n";
      await writeFile(join(dir, "reqs/900-outer.md"), story);
      await mkdir(join(dir, "reqs/900-outer"));
      await writeFile(join(dir, "reqs/900-outer/inner.md"), story);
      const result = await checkIn(dir, "--json");
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stdout).findings).toEqual([
        {
          severity: "error",
          rule: "invalid-parent",
          id: "900-outer/inner",
          location: "reqs/900-outer/inner.md",
          message: expect.stringContaining("900-outer"),
        },
      ]);
    } finally {
      await removeProject(dir);
    }
  });

  it("finds nothing in a sound tree", async () => {
    expect(await findings("basic")).toEqual([]);
  });
});

describe("check with test globs", () => {
  it("names the invalid test glob list and how to fix it", async () => {
    const dir = await gitProject("basic");
    try {
      await writeContextFile(dir, settingsJson({ tests: ["test/**", 3] }));
      const result = spawnSync("node", [cli, "check", "--json"], {
        cwd: dir,
        encoding: "utf8",
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        `${join(".oxolotl", "oxolotl.json")}: tests is ["test/**",3]; write a list of texts`,
      );
      await writeContextFile(dir, settingsJson({ tests: ["test/**"] }));
      expect(await checkIn(dir)).toEqual({
        stdout: "No findings.\n",
        exitCode: 0,
      });
    } finally {
      await removeProject(dir);
    }
  });
});

describe("check with the settings evolution and autonomy", () => {
  it.each<[string, Record<string, unknown>, string, string]>([
    [
      "a threshold without a number",
      { evolution: "threshold" },
      "evolution-threshold-without-number",
      'evolution is "threshold", a threshold without a number of items. Write {"threshold": <items>} with a whole number from 1, such as {"threshold": 5}.',
    ],
    [
      "an unknown autonomy level",
      { autonomy: 4 },
      "unknown-autonomy",
      "autonomy is 4. Write 2 (the coach proposes, the user decides) or 3 (the coach promotes a candidate of agent, model or effort that measures better on its canary); without the key the level is 2.",
    ],
  ])("reports %s with the next step", async (_, settings, rule, message) => {
    const dir = await gitProject("basic");
    try {
      await writeContextFile(dir, settingsJson(settings));
      const result = await checkIn(dir, "--json");
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stdout).findings).toEqual([
        {
          severity: "error",
          rule,
          id: ".oxolotl/oxolotl.json",
          location: ".oxolotl/oxolotl.json",
          message,
        },
      ]);
    } finally {
      await removeProject(dir);
    }
  });
});

describe("check with a project settings schema version", () => {
  it.each([undefined, 0])(
    "reports schema version %s with a migration step",
    async (schemaVersion) => {
      const dir = await gitProject("basic");
      try {
        await writeContextFile(dir, settingsJson({ schemaVersion }));
        const result = await checkIn(dir, "--json");
        expect(result.exitCode).toBe(1);
        expect(JSON.parse(result.stdout)).toEqual({
          schemaVersion: 2,
          findings: [
            {
              severity: "error",
              rule: "project-settings-schema-version",
              id: ".oxolotl/oxolotl.json",
              location: ".oxolotl/oxolotl.json",
              message: expect.stringContaining('Set "schemaVersion": 1'),
            },
          ],
        });
      } finally {
        await removeProject(dir);
      }
    },
  );

  it("asks the user to upgrade oxolotl for a newer schema", async () => {
    const dir = await gitProject("basic");
    try {
      await writeContextFile(dir, settingsJson({ schemaVersion: 2 }));
      const result = await checkIn(dir);
      expect(result.exitCode).toBe(1);
      expect(result.stdout).toContain(
        "Upgrade oxolotl to a release that supports 2.",
      );
    } finally {
      await removeProject(dir);
    }
  });
});

describe("check --json with pipeline files", () => {
  it("reports unknown steps, steps of the wrong kind and unknown deps", async () => {
    expect(
      (await findings("pipelines")).map(({ severity, rule, id, location }) => ({
        severity,
        rule,
        id,
        location,
      })),
    ).toEqual([
      ...["unknown-step", "unknown-step", "unknown-dep"].map((rule) => ({
        severity: "error",
        rule,
        id: "pipelines/unknown-names",
        location: ".oxolotl/pipelines/unknown-names.json",
      })),
      ...["wrong-kind", "wrong-kind", "round-step-id"].map((rule) => ({
        severity: "error",
        rule,
        id: "pipelines/wrong-kind",
        location: ".oxolotl/pipelines/wrong-kind.json",
      })),
    ]);
  });

  it("exits 1", async () => {
    expect((await check("pipelines")).exitCode).toBe(1);
  });
});

describe("check --json with an evolution folder", () => {
  it("reports a candidate that changes two fields of its step", async () => {
    const dir = await gitProject("basic");
    try {
      const live = await readFile(
        join(dir, ".oxolotl/steps/verify.md"),
        "utf8",
      );
      const steps = join(dir, ".oxolotl/evolution/steps");
      await mkdir(steps, { recursive: true });
      await writeFile(
        join(steps, "verify.md"),
        live.replace(
          "kind: verify\n",
          "kind: verify\nmodel: sonnet\neffort: high\n",
        ),
      );
      await mkdir(join(dir, ".oxolotl/evolution/proposals"));
      await writeFile(
        join(dir, ".oxolotl/evolution/proposals/verify.md"),
        "# Proposal\n",
      );
      const result = await checkIn(dir, "--json");
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stdout).findings).toEqual([
        {
          severity: "error",
          rule: "candidate-several-changes",
          id: ".oxolotl/evolution/steps/verify.md",
          location: ".oxolotl/evolution/steps/verify.md",
          message:
            "changes model, effort at once. Keep one change: one sentence of the brief or one of agent, model and effort.",
        },
      ]);
    } finally {
      await removeProject(dir);
    }
  });
});

describe("check --json with a canary", () => {
  it("reports a canary of a verify step", async () => {
    const dir = await gitProject("basic");
    try {
      const live = await readFile(
        join(dir, ".oxolotl/steps/verify.md"),
        "utf8",
      );
      const steps = join(dir, ".oxolotl/evolution/steps");
      await mkdir(steps, { recursive: true });
      await writeFile(
        join(steps, "verify.md"),
        live.replace("kind: verify\n", "kind: verify\nmodel: sonnet\n"),
      );
      await mkdir(join(dir, ".oxolotl/evolution/proposals"));
      await writeFile(
        join(dir, ".oxolotl/evolution/proposals/verify.md"),
        "---\nshare: 3\ncanary: 2026-12-07\n---\n\n# Proposal\n",
      );
      const result = await checkIn(dir, "--json");
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stdout).findings).toEqual([
        {
          severity: "error",
          rule: "canary-on-verify-step",
          id: ".oxolotl/evolution/proposals/verify.md",
          location: ".oxolotl/evolution/proposals/verify.md",
          message:
            'runs a canary of the verify step "verify", which never runs as canary: its verdicts would judge the items that measure it. Remove the line canary; the user decides the candidate on the evidence of the proposal.',
        },
      ]);
    } finally {
      await removeProject(dir);
    }
  });
});

describe("check", () => {
  it("exits 1 and prints one line per finding with severity, file and cause", async () => {
    const result = await check("broken");
    expect(result.exitCode).toBe(1);
    await expect(result.stdout).toMatchFileSnapshot(
      "__snapshots__/check.broken.txt",
    );
  });

  it("exits 0 with warnings only", async () => {
    const result = await check("warned");
    expect(result.stdout).toMatch(/^warning reqs\/many-criteria\.md: /);
    expect(result.exitCode).toBe(0);
  });

  it("exits 0 without findings", async () => {
    expect(await check("basic")).toEqual({
      stdout: "No findings.\n",
      exitCode: 0,
    });
  });
});

describe("check of the skills a run starts", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function skillFindings(dir: string) {
    vi.stubEnv("HOME", dir);
    return (await invokeJson(dir, ["check"])).findings;
  }

  async function skill(dir: string, name: string, frontmatter: string) {
    const folder = join(dir, ".claude/skills", name);
    await mkdir(folder, { recursive: true });
    await writeFile(
      join(folder, "SKILL.md"),
      `---\nname: ${name}\n${frontmatter}---\n\n# ${name}\n`,
    );
  }

  it("reports a run purpose mapped to a skill a pipeline agent cannot find", async () => {
    const dir = await gitProject("basic");
    try {
      await skill(dir, "open-verify", "description: Verify.\n");
      await writeContextFile(
        dir,
        settingsJson({ skills: { story: "absent", verify: "open-verify" } }),
      );
      expect(await skillFindings(dir)).toEqual([
        {
          severity: "warning",
          rule: "run-skill-missing",
          id: ".oxolotl/oxolotl.json",
          location: ".oxolotl/oxolotl.json",
          message: expect.stringContaining(
            'skills maps story to "absent", but the agent claude, which starts story in a run, finds no SKILL.md',
          ),
        },
      ]);
    } finally {
      await removeProject(dir);
    }
  });

  it.each([
    { agent: "claude", findings: [] },
    {
      agent: "codex",
      findings: [
        {
          severity: "warning",
          rule: "run-skill-missing",
          id: ".oxolotl/oxolotl.json",
          location: ".oxolotl/oxolotl.json",
          message: expect.stringContaining(
            'skills maps review to "rev", but the agent codex, which starts review in a run, finds no SKILL.md',
          ),
        },
      ],
    },
  ])(
    "checks a mapped skill only for the agents of the steps that start its purpose, here $agent",
    async ({ agent, findings }) => {
      const dir = await gitProject("basic");
      try {
        await skill(dir, "rev", "description: Review.\n");
        await writeContextFile(
          dir,
          settingsJson({ skills: { review: "rev" } }),
        );
        await writeFile(
          join(dir, ".oxolotl/steps/build.md"),
          "---\nkind: build\nagent: codex\n---\n\nBuild {story}.\n",
        );
        await writeFile(
          join(dir, ".oxolotl/steps/verify.md"),
          `---\nkind: verify\npurpose: review\nagent: ${agent}\n---\n\nReview {story}.\n`,
        );
        expect(await skillFindings(dir)).toEqual(findings);
      } finally {
        await removeProject(dir);
      }
    },
  );

  it.each([
    { agent: "claude", findings: [] },
    {
      agent: "codex",
      findings: ["coordinate", "merge"].map((purpose) => ({
        severity: "warning",
        rule: "run-skill-missing",
        id: ".oxolotl/oxolotl.json",
        location: ".oxolotl/oxolotl.json",
        message: expect.stringContaining(
          `skills maps ${purpose} to "lead", but the agent codex, which starts ${purpose} in a run, finds no SKILL.md`,
        ),
      })),
    },
  ])(
    "checks the coordinator's skills against the pipeline's coordinator agent, here $agent",
    async ({ agent, findings }) => {
      const dir = await gitProject("basic");
      try {
        await skill(dir, "lead", "description: Lead.\n");
        await writeContextFile(
          dir,
          settingsJson({
            skills: { coordinate: "lead", merge: "lead" },
          }),
        );
        const pipeline = join(dir, ".oxolotl/pipelines/default.json");
        await writeFile(
          pipeline,
          JSON.stringify({
            ...JSON.parse(await readFile(pipeline, "utf8")),
            coordinator: { agent },
          }),
        );
        expect(await skillFindings(dir)).toEqual(findings);
      } finally {
        await removeProject(dir);
      }
    },
  );

  it("fails on a step file with an unknown purpose, naming the file, the value and the known purposes", async () => {
    const dir = await gitProject("basic");
    try {
      await writeFile(
        join(dir, ".oxolotl/steps/verify.md"),
        "---\nkind: verify\npurpose: audit\n---\n\nReview {story}.\n",
      );
      const result = spawnSync("node", [cli, "check"], {
        cwd: dir,
        encoding: "utf8",
      });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        `${join(".oxolotl", "steps", "verify.md")}: purpose is "audit"; write one of cut, story, bug, verify, review, fix, or remove the line`,
      );
    } finally {
      await removeProject(dir);
    }
  });

  it("warns about a run purpose mapped to a skill the model may not call", async () => {
    const dir = await gitProject("basic");
    try {
      await skill(dir, "locked-build", "disable-model-invocation: true\n");
      await skill(dir, "open-verify", "description: Verify.\n");
      await skill(dir, "locked-epic", "disable-model-invocation: true\n");
      await writeContextFile(
        dir,
        settingsJson({
          skills: {
            cut: "locked-build",
            story: "locked-build",
            verify: "open-verify",
            "raw-epic": "locked-epic",
            merge: "locked-build",
          },
        }),
      );
      expect(await skillFindings(dir)).toEqual([
        {
          severity: "warning",
          rule: "run-skill-not-invocable",
          id: ".oxolotl/oxolotl.json",
          location: ".oxolotl/oxolotl.json",
          message: expect.stringContaining('skills maps cut to "locked-build"'),
        },
        {
          severity: "warning",
          rule: "run-skill-not-invocable",
          id: ".oxolotl/oxolotl.json",
          location: ".oxolotl/oxolotl.json",
          message: expect.stringContaining(
            'skills maps story to "locked-build"',
          ),
        },
        {
          severity: "warning",
          rule: "run-skill-not-invocable",
          id: ".oxolotl/oxolotl.json",
          location: ".oxolotl/oxolotl.json",
          message: expect.stringContaining(
            'skills maps merge to "locked-build"',
          ),
        },
      ]);
    } finally {
      await removeProject(dir);
    }
  });

  it("checks each agent hook's leading skill for its own agent and finds the retired mapping", async () => {
    const dir = await gitProject("basic");
    try {
      await skill(dir, "only-claude", "disable-model-invocation: true\n");
      await writeContextFile(
        dir,
        settingsJson({
          skills: { deliver: "ship" },
          hooks: [
            {
              on: "run.ended",
              agent: "codex",
              prompt: "/only-claude with arguments",
            },
            { on: "run.ended", agent: "claude", prompt: "$only-claude" },
            { on: "run.ended", agent: "codex", prompt: "Discuss /only-claude" },
          ],
        }),
      );
      const result = spawnSync("node", [cli, "check", "--json"], {
        cwd: dir,
        encoding: "utf8",
      });
      expect(result.status, result.stderr).toBe(0);
      expect(
        JSON.parse(result.stdout).findings.filter(
          ({ rule }: { rule: string }) =>
            rule.startsWith("run-skill") || rule === "retired-deliver-skill",
        ),
      ).toMatchObject([
        {
          severity: "warning",
          rule: "run-skill-missing",
          message: expect.stringContaining(
            'hooks[0] (run.ended) starts "only-claude", but the agent codex',
          ),
        },
        {
          severity: "warning",
          rule: "run-skill-not-invocable",
          message: expect.stringContaining(
            'hooks[1] (run.ended) starts "only-claude"',
          ),
        },
        {
          severity: "warning",
          rule: "retired-deliver-skill",
          message: expect.stringContaining(
            'Set on to "run.ended", agent to the session agent and prompt',
          ),
        },
      ]);
    } finally {
      await removeProject(dir);
    }
  });
});
