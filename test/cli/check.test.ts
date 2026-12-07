import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { cli, fixtureProjects, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over fixture projects, the highest seam of the work core.
const project = fixtureProjects("basic", "broken", "warned", "pipelines");

function check(fixture: string, ...options: string[]) {
  return checkIn(project(fixture), ...options);
}

function checkIn(cwd: string, ...options: string[]) {
  const result = spawnSync("node", [cli, "check", ...options], {
    cwd,
    encoding: "utf8",
  });
  return { stdout: result.stdout, exitCode: result.status };
}

type Finding = { severity: string; rule: string; id: string; location: string };

function findings(fixture: string): Finding[] {
  return JSON.parse(check(fixture, "--json").stdout).findings;
}

describe("check --json", () => {
  it("matches the snapshot of schema version 2", async () => {
    await expect(check("broken", "--json").stdout).toMatchFileSnapshot(
      "__snapshots__/check.broken.json",
    );
  });

  it("finds nothing in a sound tree", () => {
    expect(findings("basic")).toEqual([]);
  });
});

describe("check with test globs", () => {
  it.each([["test/**"], [["test/**", 3]]])(
    "stops on tests %j, which is no list of texts, and names the value",
    async (tests) => {
      const dir = await gitProject("basic");
      try {
        await writeContextFile(dir, settingsJson({ tests }));
        const result = spawnSync("node", [cli, "check", "--json"], {
          cwd: dir,
          encoding: "utf8",
        });
        expect(result.status).toBe(1);
        expect(result.stderr).toContain(
          `.oxolotl/oxolotl.json: tests is ${JSON.stringify(tests)}; write a list of texts`,
        );

        await writeContextFile(dir, settingsJson({ tests: ["test/**"] }));
        expect(checkIn(dir)).toEqual({ stdout: "No findings.\n", exitCode: 0 });
      } finally {
        await removeProject(dir);
      }
    },
  );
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
      const result = checkIn(dir, "--json");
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
        const result = checkIn(dir, "--json");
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

        await writeContextFile(dir, settingsJson());
        expect(checkIn(dir)).toEqual({
          stdout: "No findings.\n",
          exitCode: 0,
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
      const result = checkIn(dir);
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
  it("reports unknown steps, steps of the wrong kind and unknown deps", () => {
    expect(
      findings("pipelines").map(({ severity, rule, id, location }) => ({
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

  it("exits 1", () => {
    expect(check("pipelines").exitCode).toBe(1);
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
      const result = checkIn(dir, "--json");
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
      const result = checkIn(dir, "--json");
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
  it("prints one line per finding with severity, file and cause", async () => {
    await expect(check("broken").stdout).toMatchFileSnapshot(
      "__snapshots__/check.broken.txt",
    );
  });

  it("exits 1 with an error", () => {
    expect(check("broken").exitCode).toBe(1);
  });

  it("exits 0 with warnings only", () => {
    const result = check("warned");
    expect(result.stdout).toMatch(/^warning reqs\/many-criteria\.md: /);
    expect(result.exitCode).toBe(0);
  });

  it("exits 0 without findings", () => {
    expect(check("basic")).toEqual({ stdout: "No findings.\n", exitCode: 0 });
  });
});

describe("check of the skills a run starts", () => {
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
      const result = spawnSync("node", [cli, "check", "--json"], {
        cwd: dir,
        encoding: "utf8",
        env: { ...process.env, HOME: dir },
      });

      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout).findings).toEqual([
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
        const result = spawnSync("node", [cli, "check", "--json"], {
          cwd: dir,
          encoding: "utf8",
          env: { ...process.env, HOME: dir },
        });

        expect(result.status).toBe(0);
        expect(JSON.parse(result.stdout).findings).toEqual(findings);
      } finally {
        await removeProject(dir);
      }
    },
  );

  it.each([
    { agent: "claude", findings: [] },
    {
      agent: "codex",
      findings: ["coordinate", "deliver", "merge"].map((purpose) => ({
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
            skills: { coordinate: "lead", deliver: "lead", merge: "lead" },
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
        const result = spawnSync("node", [cli, "check", "--json"], {
          cwd: dir,
          encoding: "utf8",
          env: { ...process.env, HOME: dir },
        });

        expect(result.status).toBe(0);
        expect(JSON.parse(result.stdout).findings).toEqual(findings);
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
        '.oxolotl/steps/verify.md: purpose is "audit"; write one of cut, story, bug, verify, review, fix, or remove the line',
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
            deliver: "locked-build",
          },
        }),
      );
      const result = spawnSync("node", [cli, "check", "--json"], {
        cwd: dir,
        encoding: "utf8",
        env: { ...process.env, HOME: dir },
      });

      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout).findings).toEqual([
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
            'skills maps deliver to "locked-build"',
          ),
        },
      ]);
    } finally {
      await removeProject(dir);
    }
  });
});
