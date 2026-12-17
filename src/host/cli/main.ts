#!/usr/bin/env node
// Composition root of the CLI.
import { readFileSync, realpathSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  cliName,
  coachBriefFile,
  configDir,
  contextFile,
  formerContextFile,
} from "../../cross-cutting/product.model/index.ts";
import { projectStages } from "../../cross-cutting/stage.model/index.ts";
import {
  coordinatorPurposes,
  hookFormat,
  hookSkill,
  ProjectSettingsError,
  type RunHook,
  runHooks,
  runPurposes,
  type SkillMap,
  skillPurposes,
} from "../../data/project-settings.contract/index.ts";
import {
  createJsonProjectSettings,
  createJsonProjectSettingsReadOnce,
} from "../../data/project-settings.json/index.ts";
import {
  actionsOf,
  recordBuildStart,
  reportAgentHook,
  waitForHooks,
} from "../../data/run-checkouts.git/index.ts";
import type { RunReports } from "../../data/run-reports.contract/index.ts";
import { createGitRunReports } from "../../data/run-reports.git/index.ts";
import {
  checkGitHubConnection,
  githubDefaultBranch,
} from "../../data/work-store.github/index.ts";
import { UnknownAgentError } from "../../logic/agent-catalog.contract/index.ts";
import type { Evolution } from "../../logic/evolution.contract/index.ts";
import { planRqmMigration } from "../../logic/migration.rqm/index.ts";
import { createPipelines } from "../../logic/pipeline/index.ts";
import {
  defaultPipelineName,
  everyStep,
  type Pipeline,
  PipelineError,
  type Pipelines,
  type RunRequest,
  type Runs,
} from "../../logic/pipeline.contract/index.ts";
import type {
  RunFacade,
  TaskOutcome,
} from "../../logic/runner.contract/index.ts";
import { createHerdrSessionObservation } from "../../logic/runner.herdr/index.ts";
import { createScale } from "../../logic/scale/index.ts";
import type { Scale } from "../../logic/scale.contract/index.ts";
import { createStages } from "../../logic/stages/index.ts";
import type { Stages } from "../../logic/stages.contract/index.ts";
import { deliveriesToClose, itemPipelines } from "../../logic/work/index.ts";
import type {
  VerdictLinePrefix,
  Work,
} from "../../logic/work.contract/index.ts";
import {
  hookInvocation,
  invokesHook,
  ownInvocation,
} from "../cli-invocation/index.ts";
import {
  createProjectRuns,
  localMinute,
  projectCoordinatorEvents,
  projectDocumentsOf,
  projectEvolution,
  statOf,
  workOf,
  workStoreOf,
} from "../composition/index.ts";
import { ensureEditorMarker } from "../editor-marker/index.ts";
import {
  agentFocus,
  announceServer,
  appHome,
  checkMod,
  createHerdrHost,
  hcCall,
  inAppTerminal,
  installMod,
  modName,
  type ServerLaunch,
} from "../herdr-app/index.ts";
import {
  applyProjectSkills,
  bundledSkillVersions,
  companionPrompt,
  lockedSkills,
  missingSkills,
  planProjectSkills,
  SkillConflict,
  skillLedger,
} from "../project-skills/index.ts";
import { agentCatalog, runnerFor } from "../runner/index.ts";
import type { LocalUi } from "../ui-composition/index.ts";
import { createRunSettings } from "../user-settings.json/index.ts";
import { parseAddRequest, renderAddJson, renderAddLine } from "./add.ts";
import {
  HookSettingsError,
  type HookSetup,
  setUpAgentHooks,
} from "./agent-hooks.ts";
import {
  type CheckFinding,
  exitCodeOf,
  renderCheckJson,
  renderCheckList,
} from "./check.ts";
import { projectFileOf, renderDebtsJson, renderDebtsList } from "./debts.ts";
import {
  renderEditJson,
  renderMoveJson,
  renderRemoveJson,
  renderRemoveLines,
  renderSetJson,
  renderUnsetJson,
} from "./edit.ts";
import { renderEvolveJson, renderEvolveLine } from "./evolve.ts";
import { type CommandHelp, renderCommandHelp, renderOverview } from "./help.ts";
import {
  agentsByStartedPurpose,
  hookAgents,
  installedAgentsForInit,
  knownProjectAgents,
  parseStages,
  projectAgents,
  writeProjectInstructions,
} from "./init.ts";
import { pipelineForRun, unknownItemPipelines } from "./item-pipelines.ts";
import {
  headCommit,
  parseSha,
  parseVerifier,
  renderBuiltJson,
  renderBuiltLine,
  renderChangesJson,
  renderChangesLine,
  renderVerifiedJson,
  renderVerifiedLine,
} from "./mark.ts";
import {
  renderMessagesJson,
  renderMessagesText,
  tasksWithMessages,
} from "./messages.ts";
import {
  applyChanges,
  plannedChanges,
  renderMigrateJson,
  renderMigrateList,
} from "./migrate.ts";
import { renderNextJson, renderNextList } from "./next.ts";
import { projectRootOf } from "./root.ts";
import {
  renderPointsJson,
  renderPointsLines,
  renderRunAdvanceJson,
  renderRunAdvanceLines,
  renderRunAnswerJson,
  renderRunAskJson,
  renderRunDeferJson,
  renderRunDeferLines,
  renderRunDispatchJson,
  renderRunFinishLines,
  renderRunMergeJson,
  renderRunMergeLines,
  renderRunReadyJson,
  renderRunReadyLines,
  renderRunReportJson,
  renderRunStartJson,
  renderRunStartLines,
  renderRunWaitJson,
  renderRunWaitLines,
} from "./run.ts";
import {
  parseCriterionNumber,
  renderCriterionJson,
  renderCriterionLine,
  renderShowJson,
  renderShowText,
} from "./show.ts";
import { renderStatusJson, renderStatusTree } from "./status.ts";
import { type Texts, textsFor } from "./texts/index.ts";
import { deliveriesOnBranch, renderToClose } from "./to-close.ts";
import {
  isOpen,
  keepTodos,
  parseWork,
  projectTodos,
  renderFailures,
  renderProjectsTodoList,
  renderTodoAddJson,
  renderTodoAddLine,
  renderTodoDoneJson,
  renderTodoDoneLine,
  renderTodoList,
  renderTodoListJson,
  todosUnder,
} from "./todo.ts";

type Outcome = {
  output: string;
  exitCode: number;
  /** Written to stderr after the output, such as the projects --root could not read. */
  diagnostics?: string;
};

/** The project around the working directory. */
type Project = {
  dir: string;
  workDir: string | null;
  work: Work;
  pipelines: Pipelines;
  itemPipelines: () => ReturnType<typeof itemPipelines>;
  checkItemPipelines: () => Promise<CheckFinding[]>;
  evolution: Evolution;
  checkSettings: () => Promise<CheckFinding[]>;
  scale: Scale;
  stages: Stages;
  reports: RunReports;
  runs: Runs;
  workClose: "oxo" | "pr" | null;
  deliveriesToClose: () => ReturnType<typeof deliveriesToClose>;
};

const optionSpecs = {
  bind: { type: "string" },
  tracker: { type: "string" },
  stages: { type: "string" },
  map: { type: "string", multiple: true },
  skill: { type: "string" },
  sha: { type: "string" },
  by: { type: "string" },
  source: { type: "string", short: "s" },
  due: { type: "string" },
  when: { type: "string" },
  all: { type: "boolean" },
  root: { type: "string" },
  path: { type: "string" },
  "dry-run": { type: "boolean" },
  pipeline: { type: "string" },
  run: { type: "string" },
  agent: { type: "string" },
  session: { type: "string" },
  timeout: { type: "string" },
  summary: { type: "string" },
  result: { type: "string" },
  step: { type: "string", multiple: true },
  model: { type: "string", multiple: true },
  effort: { type: "string", multiple: true },
  worktree: { type: "boolean" },
  "no-worktree": { type: "boolean" },
  parallel: { type: "boolean" },
  evidence: { type: "string" },
  unmet: { type: "string" },
  na: { type: "string" },
  parent: { type: "string" },
  "blocked-by": { type: "string", multiple: true },
  refs: { type: "string", multiple: true },
  disposition: { type: "string" },
  trigger: { type: "string", multiple: true },
  paths: { type: "string", multiple: true },
  area: { type: "string" },
  size: { type: "string" },
  "to-close": { type: "boolean" },
} as const;
type OptionName = keyof typeof optionSpecs;
type Options = { json: boolean } & {
  [Name in OptionName]?: (typeof optionSpecs)[Name] extends { type: "boolean" }
    ? boolean
    : (typeof optionSpecs)[Name] extends { multiple: true }
      ? string[]
      : string;
};

type Invocation = {
  /** Opens the project around the working directory; fails outside a git repository. */
  open(): Promise<Project>;
  /** The work of the project in `dir`; null when it has no work store. */
  workAt(dir: string): Promise<Work | null>;
  /** All of stdin; throws UsageError when stdin is a terminal. */
  stdin(): Promise<string>;
  /** Local time as YYYY-MM-DD HH:MM. */
  now(): string;
  waitRunner(): Pick<RunFacade, "waitForWorkers">;
  /** The texts for people, in the user's language. */
  texts: Texts;
  /** The positional arguments after the command name. */
  ids: string[];
  options: Options;
};
type Command = {
  /** What the command does, for --help. */
  summary: string;
  /** The arguments after the command name, for the usage line. */
  synopsis: string;
  /** Option names besides --json. */
  options: OptionName[];
  /** How many positional arguments the command takes, such as ids; "several" is one and more. */
  positionals: 0 | 1 | 2 | 3 | 4 | "one-or-two" | "several";
  /** Throws UsageError for a missing argument before it changes anything. */
  run(invocation: Invocation): Promise<Outcome>;
};

/** One line per skill init bundles at a pinned version. */
function skillVersionLines(): string {
  return Object.entries(bundledSkillVersions)
    .map(([skill, version]) => `Bundled ${skill} version: ${version}.\n`)
    .join("");
}

/** One line per hook init set up and per hook it names as missing. */
function hookLines({ setUp, missing }: HookSetup): string {
  return [
    ...setUp.map(
      ({ agent, hook, file }) =>
        `Set up the ${hook} hook of ${agent} in ${file}.\n`,
    ),
    ...missing.map(
      ({ agent, hook, reason }) =>
        `Missing the ${hook} hook of ${agent}: ${reason}.\n`,
    ),
  ].join("");
}

function parseSkillMap(entries: string[]): SkillMap | null {
  const mapping = [];
  for (const entry of entries) {
    const [key, skill, extra] = entry.split("=");
    const purpose = skillPurposes.find((candidate) => candidate === key);
    if (purpose === undefined || !skill?.trim() || extra !== undefined)
      return null;
    mapping.push([purpose, skill.trim()]);
  }
  return Object.fromEntries(mapping);
}

/** How long `run wait` waits without --timeout: below the ten minutes an agent's shell call gets. */
const defaultWaitSeconds = 540;

const commands: Record<string, Command> = {
  init: {
    summary: "Sets up project settings, agent instructions and bundled skills.",
    synopsis:
      "[--tracker local|github] [--stages all|none|<n>,...] [--map <purpose>=<skill>]... [--json]",
    options: ["tracker", "stages", "map"],
    positionals: 0,
    run: async ({ options }) => {
      const { tracker } = options;
      if (
        tracker !== undefined &&
        tracker !== "local" &&
        tracker !== "github"
      ) {
        return {
          output: "",
          exitCode: 2,
          diagnostics: `${cliName} init: pass local or github to --tracker.\n`,
        };
      }
      const stages =
        options.stages === undefined ? undefined : parseStages(options.stages);
      if (stages === null) {
        return {
          output: "",
          exitCode: 2,
          diagnostics: `${cliName} init: pass all, none, or a comma-separated list from ${projectStages[0]} to ${projectStages[projectStages.length - 1]} to --stages.\n`,
        };
      }
      const skills =
        options.map === undefined ? undefined : parseSkillMap(options.map);
      if (skills === null) {
        throw new UsageError(
          "pass a supported purpose and a skill name to --map, such as story=tdd",
        );
      }
      const dir = projectRootOf(process.cwd());
      if (tracker === "github") checkGitHubConnection(dir);
      const settings = createJsonProjectSettings({ projectDir: dir });
      const save = await settings.prepareInitialization({
        tracker,
        stages,
        skills,
      });
      const pipelines = createPipelines(settings);
      const starterFiles = await pipelines.writeStarter();
      const runner = runnerFor(dir);
      const agents = await projectAgents(pipelines, runner, agentCatalog);
      let plan: Awaited<ReturnType<typeof planProjectSkills>>;
      try {
        plan = await planProjectSkills(dir, agents, "install");
      } catch (error) {
        if (!(error instanceof SkillConflict)) throw error;
        // The starter pipelines are already on disk, so the refusal still lists them.
        return {
          output: starterFiles.map((path) => `Wrote ${path}.\n`).join(""),
          exitCode: 1,
          diagnostics: `${cliName} init: ${error.message}\n`,
        };
      }
      const { written: skillFiles, removed: removedSkills } =
        await applyProjectSkills(dir, plan);
      const installedSkills = skillFiles.filter((path) => path !== skillLedger);
      const installed = await installedAgentsForInit(runner);
      const instructions = await writeProjectInstructions(
        dir,
        installed,
        agentCatalog,
      );
      const { diagnostics } = instructions;
      const settingsFiles = await save();
      const marker = await ensureEditorMarker(dir);
      let hooks: HookSetup;
      try {
        hooks = await setUpAgentHooks(
          dir,
          hookAgents(agents, installed, agentCatalog),
          agentCatalog,
          { hookInvocation, invokesHook },
        );
      } catch (error) {
        if (!(error instanceof HookSettingsError)) throw error;
        return {
          output: "",
          exitCode: 1,
          diagnostics: `${diagnostics}${cliName} init: ${error.message}\n`,
        };
      }
      const pane = inAppTerminal(process.env) ? await installAppPane() : null;
      if (pane !== null && "failure" in pane)
        return {
          output: "",
          exitCode: 1,
          diagnostics: `${diagnostics}${cliName} init: ${pane.failure}\n`,
        };
      const written = [
        ...starterFiles,
        ...skillFiles,
        ...instructions.written,
        ...settingsFiles,
        ...(marker === null ? [] : [marker]),
        ...hooks.written,
        ...(pane === null ? [] : await installedPaneFiles(pane.folder)),
      ];
      const output = options.json
        ? `${JSON.stringify({ schemaVersion: 1, file: contextFile, installedSkills, removedSkills, written, skillVersions: bundledSkillVersions, hooks: hooks.setUp, missingHooks: hooks.missing, pane })}\n`
        : `Project initialized in ${dir}.\n${written.map((path) => `${installedSkills.includes(path) ? "Installed" : "Wrote"} ${path}.\n`).join("")}${removedSkills.map((path) => `Removed ${path}.\n`).join("")}${skillVersionLines()}${hookLines(hooks)}${pane === null ? "" : paneLine(pane.folder)}`;
      return {
        output,
        exitCode: 0,
        diagnostics,
      };
    },
  },
  "skills remove": {
    summary: "Removes installed bundled skill files, keeping edited files.",
    synopsis: "[--json]",
    options: [],
    positionals: 0,
    run: async ({ options }) => {
      const dir = projectRootOf(process.cwd());
      const plan = await planProjectSkills(dir, [], "remove");
      const { removed } = await applyProjectSkills(dir, plan);
      return {
        output: options.json
          ? `${JSON.stringify({ schemaVersion: 1, removed })}\n`
          : removed.length === 0
            ? "No bundled skill files to remove.\n"
            : removed.map((path) => `Removed ${path}.\n`).join(""),
        exitCode: 0,
      };
    },
  },
  status: {
    summary:
      "The selected project stages, work tree and open debts. With --to-close, the delivered open issues for the current PR.",
    synopsis: "[--to-close] [--json]",
    options: ["to-close"],
    positionals: 0,
    run: async ({ open, texts, options }) => {
      const {
        work,
        workDir,
        scale,
        stages,
        workClose,
        dir,
        deliveriesToClose,
      } = await open();
      if (options["to-close"]) {
        if (workClose !== "pr")
          throw new Error(
            `${contextFile}: --to-close requires work.close set to "pr". Use it in a project that closes issues through a PR.`,
          );
        const deliveries = await deliveriesToClose();
        const items =
          deliveries.length === 0
            ? []
            : deliveriesOnBranch(
                dir,
                await githubDefaultBranch(dir),
                deliveries,
              );
        return { output: renderToClose(items, options.json), exitCode: 0 };
      }
      const [project, stageStatus, items, debts] = await Promise.all([
        scale.status(),
        stages.status(),
        work.status(options.json && workDir === null),
        work.debts(),
      ]);
      const output = options.json
        ? renderStatusJson(project, stageStatus, items, debts)
        : renderStatusTree(project, stageStatus, items, debts, texts);
      return { output, exitCode: 0 };
    },
  },
  next: {
    summary:
      "The first open project stage and unblocked open stories, bugs and due todos.",
    synopsis: "[--json]",
    options: [],
    positionals: 0,
    run: async ({ open, texts, options }) => {
      const { work, stages } = await open();
      const [items, stage] = await Promise.all([work.next(), stages.next()]);
      const output = options.json
        ? renderNextJson(items, stage)
        : renderNextList(items, stage, texts);
      return { output, exitCode: 0 };
    },
  },
  check: {
    summary:
      "Structural findings of the work store, pipeline files and project settings. Exits 1 on an error; run it after every edit and before a commit.",
    synopsis: "[--json]",
    options: [],
    positionals: 0,
    run: async ({ open, texts, options }) => {
      const {
        work,
        checkItemPipelines,
        pipelines,
        evolution,
        checkSettings,
        scale,
        stages,
      } = await open();
      const findings = (
        await Promise.all([
          work.check(),
          checkItemPipelines(),
          pipelines.check(),
          evolution.check(),
          checkSettings(),
          scale.check(),
          stages.check(),
        ])
      ).flat();
      const output = options.json
        ? renderCheckJson(findings)
        : renderCheckList(findings, texts);
      return { output, exitCode: exitCodeOf(findings) };
    },
  },
  evolve: {
    summary: `Starts a coach session in the project's folder through the runner's default agent. It uses the bundled brief unless you supply your own in ${coachBriefFile}. The same applies after a merge. Refused while the setting evolution is off, and while a candidate or proposal waits for the user's answer; a proposal whose canary runs waits for measures, not for an answer. Run it in a terminal of a runner.`,
    synopsis: "[--json]",
    options: [],
    positionals: 0,
    run: async ({ open, texts, options }) => {
      const { evolution } = await open();
      const started = await evolution.startCoach();
      const output = options.json
        ? renderEvolveJson(started)
        : renderEvolveLine(started, texts);
      return { output, exitCode: 0 };
    },
  },
  companion: {
    summary:
      "Starts a companion beside the named or calling session, using its agent unless overridden. Get consent to share the transcript and project records first.",
    synopsis: "[--session <terminal>] [--agent <agent>] [--json]",
    options: ["session", "agent"],
    positionals: 0,
    run: async ({ options }) => {
      const workspace = projectRootOf(process.cwd());
      const runner = runnerFor(workspace);
      const session = options.session ?? runner.ownSession();
      const prompt = await companionPrompt(session);
      const { handle, beside } = await runner.launchCompanion({
        session,
        workspace,
        agent: options.agent ?? null,
        model: null,
        effort: null,
        prompt,
      });
      return {
        output: options.json
          ? `${JSON.stringify({ schemaVersion: 1, terminal: handle, beside })}\n`
          : `Companion started in ${handle}${beside ? " beside" : " in a separate tab, not beside"} session ${session}.\n`,
        exitCode: 0,
      };
    },
  },
  messages: {
    summary:
      "The messages the user typed into the session of every task of the item's runs, each with its time: from the task's start up to the next task in the same session or the session's end, read live from the runner and written nowhere. A task whose session the runner cannot read names the reason. Run it in a terminal of a runner.",
    synopsis: "<id> [--json]",
    options: [],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const { dir, work } = await open();
      const { id } = await work.show(onlyId(ids));
      const runner = runnerFor(dir);
      const runs = [];
      for (const run of await runner.runsOf(id)) {
        const taskIds = run.tasks.map(({ taskId }) => taskId);
        runs.push({
          run,
          messages: await runner.userMessages(run.runId, taskIds),
        });
      }
      const tasks = tasksWithMessages(runs);
      const output = options.json
        ? renderMessagesJson(id, tasks)
        : renderMessagesText(id, tasks, texts);
      return { output, exitCode: 0 };
    },
  },
  debts: {
    summary: "The open debts that apply when reading <file>.",
    synopsis: "--path <file> [--json]",
    options: ["path"],
    positionals: 0,
    run: async ({ open, options }) => {
      const path = requiredOption(options.path, "path");
      const { dir, work } = await open();
      const file = await projectFileOf(dir, path, process.cwd());
      const debts = await work.readDebts(file);
      const output = options.json
        ? renderDebtsJson(file, debts)
        : renderDebtsList(debts);
      return { output, exitCode: 0 };
    },
  },
  show: {
    summary:
      "One work item or debt: its title, text, criteria with their verdict lines, and every fact it stores.",
    synopsis: "<id> [--json]",
    options: [],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const id = onlyId(ids);
      const { work, reports } = await open();
      const record = await work.show(id);
      const report = await reports.load(record.id);
      const output = options.json
        ? renderShowJson(record, report)
        : renderShowText(record, report, texts);
      return { output, exitCode: 0 };
    },
  },
  criterion: {
    summary:
      "Ticks criterion <n> of a story or bug with an evidence or n/a line below it, or opens it with an unmet line; the line replaces its earlier evidence, unmet or n/a lines. A criterion with an overruled line stays as it is, and the command exits 1.",
    synopsis:
      "<id> <n> (--evidence <text> | --unmet <text> | --na <text>) [--json]",
    options: ["evidence", "unmet", "na"],
    positionals: 2,
    run: async ({ open, texts, ids, options }) => {
      const [id, numberText] = ids as [string, string];
      const { prefix, text } = verdictLineOf(options);
      const number = parseCriterionNumber(numberText);
      const { work } = await open();
      const verdict = await work.markCriterion(id, number, prefix, text);
      const output = options.json
        ? renderCriterionJson(id, number, verdict)
        : renderCriterionLine(id, number, verdict, texts);
      return { output, exitCode: 0 };
    },
  },
  built: {
    summary:
      "The builder's last step: stores the commit as built (HEAD, or --sha) and removes the verdict on the earlier build.",
    synopsis: "<id> [--sha <sha>] [--json]",
    options: ["sha"],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const id = onlyId(ids);
      const { dir, work } = await open();
      const sha = commitOf(options.sha, dir);
      await work.markBuilt(id, sha);
      const output = options.json
        ? renderBuiltJson(id, sha)
        : renderBuiltLine(id, sha, texts);
      return { output, exitCode: 0 };
    },
  },
  verified: {
    summary:
      "The verifier's last step when the build holds: stores the commit and the verifier, who is never the builder. Exits 1 and writes nothing while the item carries changes, which only a new build clears.",
    synopsis: "<id> --by <verifier> [--sha <sha>] [--json]",
    options: ["sha", "by"],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const id = onlyId(ids);
      const verifier = parseVerifier(requiredOption(options.by, "by"));
      const { dir, work } = await open();
      const sha = commitOf(options.sha, dir);
      await work.markVerified(id, sha, verifier);
      const output = options.json
        ? renderVerifiedJson(id, sha, verifier)
        : renderVerifiedLine(id, sha, verifier, texts);
      return { output, exitCode: 0 };
    },
  },
  changes: {
    summary:
      "The verifier's last step when a criterion is unmet or the review has a finding: stores the commit and the verifier and removes verified.",
    synopsis: "<id> --by <verifier> [--sha <sha>] [--json]",
    options: ["sha", "by"],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const id = onlyId(ids);
      const verifier = parseVerifier(requiredOption(options.by, "by"));
      const { dir, work } = await open();
      const sha = commitOf(options.sha, dir);
      await work.markChanges(id, sha, verifier);
      const output = options.json
        ? renderChangesJson(id, sha, verifier)
        : renderChangesLine(id, sha, verifier, texts);
      return { output, exitCode: 0 };
    },
  },
  add: {
    summary:
      "Adds an epic, feature, story, bug or debt. Give <name> locally; omit it in a GitHub project. Stdin: the title on the first line, the body after it. --parent, --blocked-by, --disposition and --skill fit an item, --trigger, --paths, --area and --size a debt; repeat a list option for each entry.",
    synopsis:
      "<type> [<name>] [--parent <id>] [--blocked-by <id>]... [--refs <ref>]... [--disposition <role>] [--skill <name>] [--trigger <trigger>]... [--paths <glob>]... [--area <area>] [--size S|M|L] [--json] < work",
    options: [
      "parent",
      "blocked-by",
      "refs",
      "disposition",
      "skill",
      "trigger",
      "paths",
      "area",
      "size",
    ],
    positionals: "one-or-two",
    run: async ({ open, stdin, texts, ids, options }) => {
      const type = onlyId(ids);
      const name = ids[1] ?? null;
      const { work, workDir } = await open();
      if (workDir !== null && name === null)
        return {
          output: "",
          exitCode: 2,
          diagnostics: `Usage: ${cliName} add <type> <name> [--parent <id>] [--json] < work\n`,
        };
      if (workDir === null && name !== null)
        return {
          output: "",
          exitCode: 2,
          diagnostics: `${cliName} add: omit <name> in a GitHub project. The tracker assigns the id.\n`,
        };
      const request = parseAddRequest(
        type,
        name,
        options,
        parseWork(await stdin()),
      );
      const id = await work.add(request);
      const output = options.json
        ? renderAddJson(id, request.type)
        : renderAddLine(id, texts);
      return { output, exitCode: 0 };
    },
  },
  edit: {
    summary:
      "Replaces the title and text of a work item or debt and keeps its stored facts. Stdin: the title on the first line, the text after it. A story's or bug's criteria are those of the new text. Changes nothing and exits 1 when check would find something new.",
    synopsis: "<id> [--json] < work",
    options: [],
    positionals: 1,
    run: async ({ open, stdin, texts, ids, options }) => {
      const id = onlyId(ids);
      const { work } = await open();
      const { title, body } = parseWork(await stdin());
      await work.editText(id, title, body);
      const output = options.json
        ? renderEditJson(id)
        : `${texts.edited(id)}\n`;
      return { output, exitCode: 0 };
    },
  },
  set: {
    summary:
      "Sets a stored fact of a work item or debt, every other byte of the file kept: one value, or one or more entries of blocked_by, refs, trigger or paths. built, verified and changes have commands of their own. Changes nothing and exits 1 for a fact the record does not carry, and when check would find something new.",
    synopsis: "<id> <fact> <value>... [--json]",
    options: [],
    positionals: "several",
    run: async ({ open, texts, ids, options }) => {
      const [id, fact, ...values] = ids;
      if (id === undefined || fact === undefined || values.length === 0) {
        throw new UsageError("set needs an id, a fact and a value");
      }
      const { work } = await open();
      await work.setFact(id, fact, values);
      const output = options.json
        ? renderSetJson(id, fact, values)
        : `${texts.factSet(id, fact, values.join(", "))}\n`;
      return { output, exitCode: 0 };
    },
  },
  unset: {
    summary:
      "Removes a stored fact of a work item or debt, every other byte of the file kept; refuses like set.",
    synopsis: "<id> <fact> [--json]",
    options: [],
    positionals: 2,
    run: async ({ open, texts, ids, options }) => {
      const [id, fact] = ids as [string, string];
      const { work } = await open();
      await work.removeFact(id, fact);
      const output = options.json
        ? renderUnsetJson(id, fact)
        : `${texts.factRemoved(id, fact)}\n`;
      return { output, exitCode: 0 };
    },
  },
  move: {
    summary:
      "Moves a work item under an existing parent. Locally, <to> also lets you choose a new id. References follow when an id changes.",
    synopsis: "<id> (<to> | --parent <id>) [--json]",
    options: ["parent"],
    positionals: "one-or-two",
    run: async ({ open, texts, ids, options }) => {
      const id = onlyId(ids);
      const target = ids[1];
      const { parent } = options;
      if ((target === undefined) === (parent === undefined))
        throw new UsageError("pass a destination or --parent");
      const { work, workDir } = await open();
      let to: string;
      if (parent !== undefined) to = await work.moveUnder(id, parent);
      else if (target !== undefined && workDir !== null) {
        to = target;
        await work.move(id, to);
      } else {
        return {
          output: "",
          exitCode: 2,
          diagnostics: `${cliName} move: use --parent <id> in a GitHub project.\n`,
        };
      }
      const output = options.json
        ? renderMoveJson(id, to)
        : `${texts.moved(id, workDir === null && parent !== undefined ? parent : to)}\n`;
      return { output, exitCode: 0 };
    },
  },
  remove: {
    summary:
      "Deletes a work item or debt and lists remaining references. Locally, deletion includes the item's children.",
    synopsis: "<id> [--json]",
    options: [],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const id = onlyId(ids);
      const { work } = await open();
      const left = await work.discard(id);
      const output = options.json
        ? renderRemoveJson(id, left)
        : renderRemoveLines(id, left, texts);
      return { output, exitCode: 0 };
    },
  },
  "todo add": {
    summary:
      "Adds a todo. Stdin: the title on the first line, the body after it. --due is the first day it is due, --when the event it waits for.",
    synopsis: "-s <source> [--due YYYY-MM-DD] [--when <event>] [--json] < work",
    options: ["source", "due", "when"],
    positionals: 0,
    run: async ({ open, stdin, now, texts, options }) => {
      const source = requiredOption(options.source, "source");
      const { work } = await open();
      const todo = await work.addTodo(
        {
          ...parseWork(await stdin()),
          source,
          due: options.due ?? null,
          when: options.when ?? null,
        },
        now(),
      );
      const output = options.json
        ? renderTodoAddJson(todo)
        : renderTodoAddLine(todo, texts);
      return { output, exitCode: 0 };
    },
  },
  "todo done": {
    summary: "Marks a todo done.",
    synopsis: "<id> [--json]",
    options: [],
    positionals: 1,
    run: async ({ open, now, texts, ids, options }) => {
      const id = onlyId(ids);
      const { work } = await open();
      const done = now();
      await work.markDone(id, done);
      const output = options.json
        ? renderTodoDoneJson(id, done)
        : renderTodoDoneLine(id, done, texts);
      return { output, exitCode: 0 };
    },
  },
  "todo list": {
    summary:
      "Lists the open todos; --all adds the done ones, --root lists every project below <dir>.",
    synopsis: "[--all] [--root <dir>] [--json]",
    options: ["all", "root"],
    positionals: 0,
    run: async ({ open, workAt, texts, options }) => {
      const { projects, failures } =
        options.root === undefined
          ? {
              projects: [
                await open().then(({ dir, work }) => projectTodos(dir, work)),
              ],
              failures: [],
            }
          : await todosUnder(options.root, workAt);
      const shown = options.all ? projects : keepTodos(projects, isOpen);
      const output = options.json
        ? renderTodoListJson(shown)
        : options.root === undefined
          ? renderTodoList(
              shown.flatMap((project) => project.todos),
              texts,
            )
          : renderProjectsTodoList(shown, texts);
      return {
        output,
        exitCode: failures.length === 0 ? 0 : 1,
        diagnostics: renderFailures(failures),
      };
    },
  },
  "run start": {
    summary:
      'Starts a run of stories, bugs, todos and debts, worked in the order given: the worktree choice from Settings for this project (default on, --worktree for a new branch, --no-worktree for the current checkout), a run, the tasks of the pipeline (each item uses its pipeline or "default", --pipeline overrides all items for this run), and their coordinator. Every item gets every step of the pipeline; --step, repeated, takes only the steps named. An item that gets a verify step gets review: required; one without a build step must be built. The run adds no step the pipeline does not list. --model and --effort, each <step>=<value> and repeatable, set a step\'s model and effort for this run. --parallel starts a run with a worktree of its own per group of items that no blocked_by connects, so independent items run in parallel. Run it in a terminal of a runner.',
    synopsis:
      "<id>... [--pipeline <name>] [--step <step>]... [--model <step>=<model>]... [--effort <step>=<effort>]... [--worktree | --no-worktree] [--parallel] [--json]",
    options: [
      "pipeline",
      "step",
      "model",
      "effort",
      "worktree",
      "no-worktree",
      "parallel",
    ],
    positionals: "several",
    run: async ({ open, texts, ids, options }) => {
      if (options.worktree && options["no-worktree"])
        throw new UsageError("Choose only one worktree flag.");
      const { dir, runs, pipelines, itemPipelines: selections } = await open();
      const name = options.pipeline ?? pipelineForRun(ids, await selections());
      const pipeline = await pipelines.pipeline(name);
      const started = await runs.start({
        items: ids,
        pipeline: name,
        worktree: options["no-worktree"]
          ? false
          : (options.worktree ?? (await createRunSettings().worktree(dir))),
        parallel: options.parallel === true,
        max: null,
        only: onlySteps(pipeline, options.step, ids),
        setups: stepSetups(pipeline, options.model, options.effort),
        coordinator: null,
      });
      const output = options.json
        ? renderRunStartJson(started)
        : renderRunStartLines(started, texts);
      return { output, exitCode: 0 };
    },
  },
  "run merge": {
    summary:
      "Merges the branch of a finished run into the branch it started from. Refused while a task of the run still works; a conflict changes nothing, names the files and exits 1.",
    synopsis: "<run> [--json]",
    options: [],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const runId = onlyId(ids);
      const { runs } = await open();
      const merged = await runs.merge(runId);
      const output = options.json
        ? renderRunMergeJson(merged)
        : renderRunMergeLines(merged, texts);
      return { output, exitCode: merged.outcome === "merged" ? 0 : 1 };
    },
  },
  "run advance": {
    summary:
      "The decision after a verify task of a run: done for a verified item; for an unmet one, a fix task followed by the required checks until the pipeline's fix rounds (--pipeline, default \"default\") are used up. With merge: auto, the coordinator's last successful advance merges the run after all checks passed; with skills.merge mapped it leaves the branch unmerged and names that skill with branch and base. The coordinator runs it in its own session, where the run works.",
    synopsis: "<id> [--pipeline <name>] [--run <run>] [--json]",
    options: ["pipeline", "run"],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const id = onlyId(ids);
      const { runs } = await open();
      const advanced = await runs.advance(
        id,
        options.pipeline ?? defaultPipelineName,
        options.run,
      );
      const output = options.json
        ? renderRunAdvanceJson(advanced)
        : renderRunAdvanceLines(advanced, texts);
      return { output, exitCode: 0 };
    },
  },
  "run ready": {
    summary:
      "The run's tasks that wait for nothing and that no worker holds yet, for the coordinator to start.",
    synopsis: "<run> [--json]",
    options: [],
    positionals: 1,
    run: async ({ texts, ids, options }) => {
      const runId = onlyId(ids);
      const tasks = await ownRunner().readyTasks(runId);
      const output = options.json
        ? renderRunReadyJson(runId, tasks)
        : renderRunReadyLines(runId, tasks, texts);
      return { output, exitCode: 0 };
    },
  },
  "run dispatch": {
    summary:
      "Starts a worker on a ready task where the run works, with the agent, model and effort the coordinator's brief lists for it; without --agent the runner's default agent. The coordinator runs it in its own session.",
    synopsis:
      "<run> <task> [--agent <agent>] [--model <model>] [--effort <effort>] [--json]",
    options: ["agent", "model", "effort"],
    positionals: 2,
    run: async ({ texts, ids, options }) => {
      const [runId, taskId] = ids as [string, string];
      const dir = projectRootOf(process.cwd());
      if (!(await waitForHooks(dir, runId, 0)))
        throw new PipelineError(
          `Run ${runId} has waiting hooks. Use run wait-hooks for this run, then dispatch again.`,
        );
      await recordBuildStart(dir, runId, taskId);
      const runner = runnerFor(dir);
      await runner.startWorker({
        runId,
        taskId,
        agent: options.agent ?? null,
        model: singleOption(options.model, "model"),
        effort: singleOption(options.effort, "effort"),
      });
      await projectCoordinatorEvents(dir, runner).dispatched(runId, taskId);
      const output = options.json
        ? renderRunDispatchJson(runId, taskId)
        : `${texts.runWorkerStarted(taskId)}\n`;
      return { output, exitCode: 0 };
    },
  },
  "run wait": {
    summary: `Waits until a worker of the run finishes, fails, asks or is blocked, at most --timeout seconds (default ${defaultWaitSeconds}), and answers that news and any that came with it; each piece of news is answered once. The coordinator runs it in its own session.`,
    synopsis: "<run> [--timeout <seconds>] [--json]",
    options: ["timeout"],
    positionals: 1,
    run: async ({ texts, ids, options, waitRunner }) => {
      const runId = onlyId(ids);
      const events = await waitRunner().waitForWorkers(
        runId,
        waitSecondsOf(options.timeout) * 1000,
      );
      if (events.length) {
        const dir = projectRootOf(process.cwd());
        await projectCoordinatorEvents(dir, runnerFor(dir)).received(
          runId,
          events,
        );
      }
      const output = options.json
        ? renderRunWaitJson(runId, events)
        : renderRunWaitLines(runId, events, texts);
      return { output, exitCode: 0 };
    },
  },
  "run complete": {
    summary:
      "Reports the task the worker's session holds as completed to the run's coordinator: --summary in one line, --result with what the worker did, found and left open, problems it found included. The worker runs it in its own session.",
    synopsis: "--summary <line> --result <text> [--json]",
    options: ["summary", "result"],
    positionals: 0,
    run: (invocation) => reportTask(invocation, "completed"),
  },
  "run fail": {
    summary:
      "Reports that the worker could not finish the task its session holds, such as without access to the repository: --summary in one line, --result with why. The worker runs it in its own session.",
    synopsis: "--summary <line> --result <text> [--json]",
    options: ["summary", "result"],
    positionals: 0,
    run: (invocation) => reportTask(invocation, "failed"),
  },
  "run point": {
    summary:
      "Records a choice to confirm or an action for the user from the current worker, without waiting for an answer.",
    synopsis: "<id> <choice|action> <text> <reason> [--json]",
    options: [],
    positionals: 4,
    run: async ({ open, ids, options }) => {
      const [item, kind, text, reason] = ids;
      if (
        !item?.trim() ||
        (kind !== "choice" && kind !== "action") ||
        !text?.trim() ||
        !reason?.trim()
      )
        throw new UsageError(
          "run point requires an item, choice or action, text and reason",
        );
      const { runs } = await open();
      const point = await runs.recordPoint({ item, kind, text, reason });
      const output = options.json
        ? renderPointsJson([point])
        : renderPointsLines([point]);
      return { output, exitCode: 0 };
    },
  },
  "run wait-hooks": {
    summary: `Waits for the run's waiting hooks for at most --timeout seconds (up to ${defaultWaitSeconds}, the default). Repeat while pending is true; each hook keeps its own deadline.`,
    synopsis: "<run> [--timeout <seconds>] [--json]",
    options: ["timeout"],
    positionals: 1,
    run: async ({ ids, options }) => {
      const run = onlyId(ids);
      const seconds = Math.min(
        waitSecondsOf(options.timeout),
        defaultWaitSeconds,
      );
      const pending = !(await waitForHooks(
        projectRootOf(process.cwd()),
        run,
        seconds * 1000,
      ));
      const output = options.json
        ? `${JSON.stringify({ schemaVersion: 1, run, pending }, null, 2)}\n`
        : pending
          ? "Hooks still pending. Repeat run wait-hooks.\n"
          : "No waiting hooks pending.\n";
      return { output, exitCode: 0 };
    },
  },
  "run hook-result": {
    summary:
      "Reports the outcome of an agent hook. Include --result with the reason for a failure. Use the run and action from the hook's prompt.",
    synopsis: "<run> <action> [--result <failure>] [--json]",
    options: ["result"],
    positionals: 2,
    run: async ({ ids: [run, action], options }) => {
      if (!run || !action || options.result?.trim() === "")
        throw new UsageError(
          "run hook-result requires a run, an action and a non-blank reason if it failed",
        );
      await reportAgentHook(
        projectRootOf(process.cwd()),
        run,
        action,
        options.result,
      );
      const output = options.json
        ? `${JSON.stringify({ schemaVersion: 1, run, action, reported: true }, null, 2)}\n`
        : "Hook result recorded.\n";
      return { output, exitCode: 0 };
    },
  },
  "run actions": {
    summary:
      "Lists hooks started by a run and their outcomes, including after the run ended.",
    synopsis: "<run> [--json]",
    options: [],
    positionals: 1,
    run: async ({ ids, options }) => {
      const run = onlyId(ids);
      const actions = await actionsOf(projectRootOf(process.cwd()), run);
      const output = options.json
        ? `${JSON.stringify({ schemaVersion: 1, run, actions }, null, 2)}\n`
        : actions
            .map(
              ({ event, action, status }) =>
                `${event.event} ${"command" in action ? action.command : `${action.agent} ${action.prompt}`}: ${status}\n`,
            )
            .join("");
      return { output, exitCode: 0 };
    },
  },
  "run points": {
    summary: "Lists the worker points of a run, including after it ended.",
    synopsis: "<run> [--json]",
    options: [],
    positionals: 1,
    run: async ({ open, ids, options }) => {
      const { runs } = await open();
      const points = await runs.pointsOf(onlyId(ids));
      const output = options.json
        ? renderPointsJson(points)
        : renderPointsLines(points);
      return { output, exitCode: 0 };
    },
  },
  "run ask": {
    summary:
      "Puts a question to the coordinator of the worker's run and returns at once; the worker ends its turn, and the answer arrives as a message. The worker runs it in its own session.",
    synopsis: "<question> [--json]",
    options: [],
    positionals: 1,
    run: async ({ texts, ids, options }) => {
      const asked = await ownRunner().askCoordinator(onlyId(ids));
      const output = options.json
        ? renderRunAskJson(asked)
        : `${texts.runAsked(asked.questionId)}\n`;
      return { output, exitCode: 0 };
    },
  },
  "run needs-user": {
    summary:
      "Reports the coordinator's question to the run's user.needed hooks before asking the user.",
    synopsis: "<run> <id> <question> [--json]",
    options: [],
    positionals: 3,
    run: async ({ texts, ids, options }) => {
      const [runId, item, question] = ids;
      if (!runId?.trim() || !item?.trim() || !question?.trim())
        throw new UsageError(
          "run needs-user requires a run, item and question",
        );
      const dir = projectRootOf(process.cwd());
      await projectCoordinatorEvents(dir, runnerFor(dir)).userNeeded(
        runId,
        item,
        question,
      );
      const output = options.json
        ? `${JSON.stringify({ schemaVersion: 1, runId, item, question }, null, 2)}\n`
        : `${texts.runNeedsUser(item)}\n`;
      return { output, exitCode: 0 };
    },
  },
  "run answer": {
    summary:
      "Answers a worker's question, as run wait named it, with the answer text; the worker gets the answer as a message. The coordinator runs it in its own session.",
    synopsis: "<run> <question> <answer> [--json]",
    options: [],
    positionals: 3,
    run: async ({ texts, ids, options }) => {
      const [runId, questionId, answer] = ids as [string, string, string];
      await ownRunner().answerQuestion({ runId, questionId, answer });
      const output = options.json
        ? renderRunAnswerJson(runId, questionId)
        : `${texts.runAnswered(questionId)}\n`;
      return { output, exitCode: 0 };
    },
  },
  "run defer": {
    summary: `Defers an item at any point in its run. Commits an end report in ${configDir}runs/<id>.md so the item can be picked up later. Run it where the run works.`,
    synopsis: "<id> [--pipeline <name>] [--run <run>] [--json]",
    options: ["pipeline", "run"],
    positionals: 1,
    run: async ({ open, texts, ids, options }) => {
      const id = onlyId(ids);
      const { runs } = await open();
      const deferred = await runs.defer(
        id,
        options.pipeline ?? defaultPipelineName,
        options.run,
      );
      const output = options.json
        ? renderRunDeferJson(deferred)
        : renderRunDeferLines(deferred, texts);
      return { output, exitCode: 0 };
    },
  },
  "run finish": {
    summary: `Records an end report in ${configDir}runs/<id>.md after all tasks of an item without verification completed, or after the user chose to stop at a decision point. Run it where the run works.`,
    synopsis:
      "<id> <run> <tasks_completed|stopped> [--pipeline <name>] [--json]",
    options: ["pipeline"],
    positionals: 3,
    run: async ({ open, texts, ids, options }) => {
      const [id, runId, reason] = ids;
      if (
        id === undefined ||
        runId === undefined ||
        (reason !== "tasks_completed" && reason !== "stopped")
      ) {
        throw new UsageError(
          "run finish requires an item, a run and a finish reason",
        );
      }
      const { runs } = await open();
      const finished = await runs.finish(
        id,
        options.pipeline ?? defaultPipelineName,
        runId,
        reason,
      );
      const output = options.json
        ? renderRunDeferJson(finished)
        : renderRunFinishLines(finished, texts);
      return { output, exitCode: 0 };
    },
  },
  ui: {
    summary:
      "Serves this project's views and prints a browser link. Listens on loopback unless --bind names one private IP.",
    synopsis: "[--bind <ip>] [--json]",
    options: ["bind"],
    positionals: 0,
    run: async ({ texts, options }) => {
      const dir = projectRootOf(process.cwd());
      // Listening before the address shows, so a client that stops the server at once stops it cleanly.
      const stopped = stopRequested();
      // Loaded here only: the facade would slow every other command's start.
      const { serveLocalUi, projectFolderHost } = await import(
        "../ui-composition/index.ts"
      );
      const served = await serveLocalUi({
        projectDir: dir,
        // In a terminal of the herdr app the app's spaces, agents and navigation serve the views.
        host: inAppTerminal(process.env)
          ? (log) =>
              createHerdrHost(
                createHerdrSessionObservation({
                  focus: agentFocus(),
                  failed: (error) =>
                    log(
                      `following the herdr app's agents failed, trying again: ${error instanceof Error ? error.message : String(error)}`,
                    ),
                }),
              )
          : () => projectFolderHost(dir),
        folders: {
          platform: process.platform,
          home: homedir(),
          env: process.env,
        },
        agents: agentCatalog,
        runnerOf: runnerFor,
        cli: ownInvocation,
        writeLog: (line) => process.stderr.write(`${line}\n`),
        port: 0,
        bind: options.bind,
      });
      const withdraw = await announceInAppTerminal(dir, served);
      process.stdout.write(
        options.json
          ? renderUiJson(served)
          : texts.uiServing(dir, served.address, served.token),
      );
      await stopped;
      let exitCode = 0;
      try {
        await withdraw();
      } catch (error) {
        exitCode = 1;
        process.stderr.write(
          `${cliName} ui: could not remove the pane's terminal labels: ${error instanceof Error ? error.message : String(error)}. Check the terminal's labels with hc get.\n`,
        );
      }
      await served.close();
      // The facade's watches of the work store and of the agents' activity have no stop: ending
      // the process ends them.
      process.exit(exitCode);
    },
  },
  migrate: {
    summary:
      "Lifts a project from the earlier rqm format. Needs a committed tree and does not commit: review the diff, run check, commit. --dry-run lists the changes and writes nothing.",
    synopsis: "[--dry-run] [--json]",
    options: ["dry-run"],
    positionals: 0,
    run: async ({ open, texts, options }) => {
      const { dir, workDir } = await open();
      if (workDir === null)
        throw new Error(
          "Migration requires a local work store. Use migrate in a project that stores its work locally.",
        );
      const dryRun = options["dry-run"] === true;
      const changes = await plannedChanges({
        projectDir: dir,
        workDir,
        head: headCommit(dir),
        plan: planRqmMigration,
      });
      if (!dryRun) await applyChanges(dir, changes);
      const output = options.json
        ? renderMigrateJson(changes, dryRun)
        : renderMigrateList(changes, dryRun, texts);
      return { output, exitCode: 0 };
    },
  },
};

const usage = `${Object.entries(commands)
  .map(([name, command]) => `Usage: ${cliName} ${name} ${command.synopsis}`)
  .join("\n")}\n`;

class UsageError extends Error {}

const helpEntries: CommandHelp[] = Object.entries(commands).map(
  ([name, { synopsis, summary }]) => ({ name, synopsis, summary }),
);

/**
 * The help the arguments ask for, or null when they do not ask for any.
 * The command is named the way it runs, so ids and option values after it do not count.
 */
function helpOf(args: string[]): string | null {
  const asked =
    args[0] === "help" || args.some((arg) => arg === "--help" || arg === "-h");
  if (!asked) return null;
  const named = args[0] === "help" ? args.slice(1) : args;
  const [first, second] = named;
  if (first === undefined || first.startsWith("-")) {
    return renderOverview(cliName, helpEntries);
  }
  const group = helpEntries.filter((entry) =>
    entry.name.startsWith(`${first} `),
  );
  if (group.length > 0 && (second === undefined || second.startsWith("-"))) {
    return renderCommandHelp(cliName, group);
  }
  const { name } = commandOf(named);
  return renderCommandHelp(
    cliName,
    helpEntries.filter((entry) => entry.name === name),
  );
}

function onlyId(ids: string[]): string {
  const [id] = ids;
  if (id === undefined) throw new UsageError("missing id");
  return id;
}

/** `only` of a run that takes the steps named, each for every item; every step without a name. */
function onlySteps(
  pipeline: Pipeline,
  named: string[] | undefined,
  ids: string[],
): RunRequest["only"] {
  if (named === undefined) return {};
  const steps = pipeline.steps.map((step) => step.id);
  const unknown = named.filter((step) => !steps.includes(step));
  if (unknown.length > 0)
    throw new UsageError(
      `--step ${unknown.join(", ")}: no step of the pipeline "${pipeline.name}"; name one of ${steps.join(", ")}`,
    );
  return Object.fromEntries(
    steps.map((step) => [step, named.includes(step) ? ids : []]),
  );
}

/** The model and effort per step that --model and --effort set; the agent and the rest keep the step's own. */
function stepSetups(
  pipeline: Pipeline,
  models: string[] | undefined,
  efforts: string[] | undefined,
): RunRequest["setups"] {
  const setups: RunRequest["setups"] = {};
  const own = (id: string) =>
    everyStep(pipeline).find((step) => step.id === id);
  const set = (
    entries: string[] | undefined,
    field: "model" | "effort",
  ): void => {
    for (const entry of entries ?? []) {
      const match = /^([^=]+)=(.+)$/.exec(entry);
      if (match?.[1] === undefined || match[2] === undefined)
        throw new UsageError(
          `--${field} ${entry}: write <step>=<${field}>, such as build=${field === "model" ? "sonnet" : "high"}`,
        );
      const [, id, value] = match;
      const step = own(id);
      // An unknown step reaches the run's start, which names the steps of the pipeline.
      const base = setups[id] ?? {
        agent: step?.agent ?? null,
        model: step?.model ?? null,
        effort: step?.effort ?? null,
      };
      setups[id] = { ...base, [field]: value };
    }
  };
  set(models, "model");
  set(efforts, "effort");
  return setups;
}

function waitSecondsOf(timeout: string | undefined): number {
  if (timeout === undefined) return defaultWaitSeconds;
  const seconds = Number(timeout);
  if (!Number.isInteger(seconds) || seconds < 1)
    throw new UsageError(
      `--timeout ${timeout}: give whole seconds, such as 300`,
    );
  return seconds;
}

/** An option the table declares repeatable, given at most once here. */
function singleOption(
  values: string[] | undefined,
  name: string,
): string | null {
  if (values === undefined) return null;
  const [value, ...more] = values;
  if (value === undefined || more.length > 0)
    throw new UsageError(`give --${name} once`);
  return value;
}

async function reportTask(
  { texts, options }: Invocation,
  outcome: TaskOutcome,
): Promise<Outcome> {
  const { runId, taskId } = await ownRunner().finishTask({
    outcome,
    summary: requiredOption(options.summary, "summary"),
    result: requiredOption(options.result, "result"),
  });
  const output = options.json
    ? renderRunReportJson(runId, taskId, outcome)
    : `${texts.runTaskReported(taskId, outcome)}\n`;
  return { output, exitCode: 0 };
}

function requiredOption(value: string | undefined, name: string): string {
  if (value === undefined) throw new UsageError(`missing --${name}`);
  return value;
}

/** The one verdict line given with --evidence, --unmet or --na. */
function verdictLineOf(options: Options): {
  prefix: VerdictLinePrefix;
  text: string;
} {
  const given = (
    [
      ["evidence", options.evidence],
      ["unmet", options.unmet],
      ["n/a", options.na],
    ] as const
  ).flatMap(([prefix, text]) => (text === undefined ? [] : [{ prefix, text }]));
  const [line] = given;
  if (line === undefined || given.length > 1) {
    throw new UsageError("pass exactly one of --evidence, --unmet, --na");
  }
  return line;
}

/** The commit given with --sha, else the commit of HEAD. */
function commitOf(sha: string | undefined, projectDir: string): string {
  return sha === undefined ? headCommit(projectDir) : parseSha(sha);
}

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) throw new UsageError("stdin is a terminal");
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

function parseInvocation(
  command: Command,
  args: string[],
): Pick<Invocation, "ids" | "options"> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      json: { type: "boolean", default: false },
      ...Object.fromEntries(
        command.options.map((name) => [name, optionSpecs[name]]),
      ),
    },
  });
  const fits =
    command.positionals === "several"
      ? positionals.length > 0
      : command.positionals === "one-or-two"
        ? positionals.length === 1 || positionals.length === 2
        : positionals.length === command.positionals;
  if (!fits) throw new UsageError("wrong number of arguments");
  return { ids: positionals, options: values as Options };
}

function isParseArgsError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    error.code.startsWith("ERR_PARSE_ARGS_")
  );
}

/**
 * The version in package.json. It lies three folders above this file both in the sources and in
 * the build, so the CLI finds it in the repository, the plugin folder and the npm package alike.
 */
function packageVersion(): string {
  const manifestUrl = new URL("../../../package.json", import.meta.url);
  const manifest: unknown = JSON.parse(readFileSync(manifestUrl, "utf8"));
  const version =
    typeof manifest === "object" && manifest !== null && "version" in manifest
      ? manifest.version
      : undefined;
  if (typeof version !== "string") {
    throw new Error(`${manifestUrl.pathname} has no string field version`);
  }
  return version;
}

/** What `ui --json` prints once the server listens (docs/cli-json.md, "ui"). */
function renderUiJson({ address, token }: LocalUi): string {
  return `${JSON.stringify({ schemaVersion: 1, address, token })}\n`;
}

/**
 * Installs the herdr app's pane (docs/herdr-facts.md, "Mods as UI host") and checks it with the
 * app; answers its folder, or why the app refused it.
 */
async function installAppPane(): Promise<
  { folder: string } | { failure: string }
> {
  const folder = await installMod({
    appHome: appHome(process.env, homedir()),
    launch: serverLaunch(),
  });
  const check = await checkMod(folder);
  return check.passed
    ? { folder }
    : {
        failure: `herdr-app check refused the pane in ${folder}:\n${check.output}\nReport it with the output above; the pane stays installed but may not open.`,
      };
}

async function installedPaneFiles(folder: string): Promise<string[]> {
  const entries = await readdir(folder, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

function paneLine(folder: string): string {
  return `Installed the herdr app's pane in ${folder}; open it with "${modName}" in the app's command palette.\n`;
}

/** How the pane starts `oxo ui`: this runtime and this CLI by their paths, and this PATH. */
function serverLaunch(): ServerLaunch {
  const cli = process.argv[1];
  const path = process.env.PATH;
  if (cli === undefined || path === undefined)
    throw new Error(
      `${cliName} init cannot tell how it was started (no script path or no PATH), so the herdr app's pane cannot start ${cliName} ui. Run ${cliName} init from a shell.`,
    );
  return {
    argv: [process.execPath, cli],
    env: { ELECTRON_RUN_AS_NODE: "1", PATH: path },
  };
}

/**
 * In a terminal of herdr-core, names the server in the terminal's labels so the herdr app's pane
 * finds it; answers how to take them back. Elsewhere there is nothing to take back.
 */
async function announceInAppTerminal(
  project: string,
  { address, token }: LocalUi,
): Promise<() => Promise<void>> {
  const terminal = process.env.HC_TERMINAL_ID;
  if (terminal === undefined || terminal === "") return async () => {};
  const hc = hcCall();
  try {
    return await announceServer(hc, terminal, { project, address, token });
  } catch (error) {
    process.stderr.write(
      `${cliName} ui: the herdr app's pane cannot find this server: ${error instanceof Error ? error.message : String(error)}. Clients that know the address and token still reach it.\n`,
    );
    return async () => {};
  }
}

/** Resolves when the user or the parent process stops the command. */
function stopRequested(): Promise<void> {
  return new Promise((resolve) => {
    process.once("SIGINT", () => resolve());
    process.once("SIGTERM", () => resolve());
  });
}

export async function runCli(
  args: string[],
  waitRunner: Invocation["waitRunner"] = ownRunner,
): Promise<number> {
  try {
    if (args.length === 1 && args[0] === "--version") {
      process.stdout.write(`${packageVersion()}\n`);
      return 0;
    }
    const help = helpOf(args);
    if (help !== null) {
      process.stdout.write(help);
      return 0;
    }
    return await runCommand(args, waitRunner);
  } catch (error) {
    if (error instanceof UsageError || isParseArgsError(error)) {
      process.stderr.write(usage);
      return 2;
    }
    throw error;
  }
}

/** The command the arguments name, two words such as "todo add" before one. */
function commandOf(args: string[]): {
  name: string;
  command: Command;
  rest: string[];
} {
  const [first, second] = args;
  const twoWords = `${first} ${second}`;
  if (second !== undefined && Object.hasOwn(commands, twoWords)) {
    return {
      name: twoWords,
      command: commands[twoWords] as Command,
      rest: args.slice(2),
    };
  }
  if (first !== undefined && Object.hasOwn(commands, first)) {
    return {
      name: first,
      command: commands[first] as Command,
      rest: args.slice(1),
    };
  }
  throw new UsageError(`unknown command ${args.join(" ")}`);
}

/** The settings of the project in `projectDir`, its ProjectContext file read once for the command. */
async function settingsIn(projectDir: string) {
  const settings = createJsonProjectSettingsReadOnce({ projectDir });
  return { settings, selection: (await settings.context()).work };
}

/** The work of the project in `projectDir`, over one reading of its ProjectContext file. */
async function workIn(projectDir: string): Promise<Work> {
  const { settings, selection } = await settingsIn(projectDir);
  return workOf(projectDir, workStoreOf(projectDir, selection), settings);
}

/** The runner of the project around the working directory, for the task commands of a run. */
function ownRunner() {
  return runnerFor(projectRootOf(process.cwd()));
}

async function openProject(
  command: string,
  options: Options,
): Promise<Project> {
  const dir = projectRootOf(process.cwd());
  const { settings, selection } = await settingsIn(dir);
  const workDir = typeof selection === "string" ? selection : null;
  const store = workStoreOf(dir, selection, issueReading(command, options));
  const work = workOf(dir, store, settings);
  const pipelines = createPipelines(settings);
  const runner = runnerFor(dir);
  const cli = ownInvocation();
  const inspect = store.inspect;
  const reports = createGitRunReports({ projectDir: dir });
  const documents = projectDocumentsOf(dir, settings);
  return {
    dir,
    workDir,
    workClose:
      typeof selection === "string" ? null : (selection.close ?? "oxo"),
    deliveriesToClose: () => deliveriesToClose(store),
    work,
    pipelines,
    itemPipelines: () => itemPipelines(store),
    checkItemPipelines: async () =>
      unknownItemPipelines(
        await itemPipelines(store),
        await settings.pipelines(),
      ),
    evolution: projectEvolution({ projectDir: dir, settings, work, runner }),
    checkSettings: async () => {
      const issue = await settings.contextVersionIssue();
      if (issue !== null)
        return [
          {
            rule: "project-settings-schema-version",
            severity: "error",
            id: issue.file,
            ...issue,
          },
        ];
      const decisionPreference = await settings.decisionPreference();
      const settingsFindings: CheckFinding[] =
        decisionPreference === undefined ||
        decisionPreference === "much" ||
        decisionPreference === "little"
          ? []
          : [
              {
                rule: "invalid-setting",
                severity: "error",
                id: contextFile,
                file: contextFile,
                key: "decisionPreference",
                value: JSON.stringify(decisionPreference),
                allowed: ["much", "little"],
              },
            ];
      const hooks = await settings.hooks();
      let configuredHooks: RunHook[] = [];
      try {
        configuredHooks = runHooks(hooks, contextFile);
      } catch (error) {
        if (!(error instanceof ProjectSettingsError)) throw error;
        settingsFindings.push({
          rule: "invalid-setting",
          severity: "error",
          id: contextFile,
          file: contextFile,
          key: "hooks",
          value: JSON.stringify(hooks),
          allowed: hookFormat,
        });
      }
      // Reading the tags fails loud on decisions that share a number.
      await documents.tags();
      const { skills } = await settings.context();
      const agentPurposes = [...runPurposes, ...coordinatorPurposes];
      const mapped = agentPurposes.flatMap((purpose) => {
        const skill = skills[purpose];
        return skill === undefined ? [] : [{ purpose, skill }];
      });
      const [agents, starting] = await Promise.all([
        knownProjectAgents(pipelines, runner, agentCatalog),
        agentsByStartedPurpose(pipelines, runner, agentCatalog),
      ]);
      const started = agentPurposes.flatMap((purpose) => {
        const skill = skills[purpose];
        const startedBy = starting.get(purpose);
        return skill === undefined || startedBy === undefined
          ? []
          : [{ purpose, skill, agents: startedBy }];
      });
      const [missing, locked, hookFindings] = await Promise.all([
        missingSkills(dir, homedir(), started),
        lockedSkills(dir, homedir(), mapped, agents),
        checkHookSkills(dir, configuredHooks),
      ]);
      const where = { id: contextFile, file: contextFile };
      return [
        ...missing.map((found) => ({
          rule: "run-skill-missing" as const,
          severity: "warning" as const,
          ...where,
          ...found,
        })),
        ...locked.map((found) => ({
          rule: "run-skill-not-invocable" as const,
          severity: "warning" as const,
          ...where,
          ...found,
        })),
        ...hookFindings,
        ...((await settings.hasDeliverMapping())
          ? [
              {
                rule: "retired-deliver-skill" as const,
                severity: "warning" as const,
                ...where,
              },
            ]
          : []),
        ...settingsFindings,
      ];
    },
    scale: createScale({
      settings,
      store:
        command === "check" && inspect !== undefined
          ? { list: async () => (await inspect()).items }
          : store,
    }),
    stages: createStages({
      settings,
      documents,
    }),
    reports,
    runs: createProjectRuns({
      projectDir: dir,
      work,
      settings,
      runner,
      agents: agentCatalog,
      cli,
      workAt: workIn,
    }),
  };
}

async function checkHookSkills(
  dir: string,
  hooks: RunHook[],
): Promise<CheckFinding[]> {
  const home = homedir();
  const findings = await Promise.all(
    hooks.map(async (hook, index): Promise<CheckFinding[]> => {
      if (!("agent" in hook)) return [];
      const skill = hookSkill(hook.prompt);
      if (skill === undefined) return [];
      const purpose = `hooks[${index}] (${hook.on})`;
      const where = {
        id: contextFile,
        file: contextFile,
        severity: "warning" as const,
        hook: true as const,
      };
      const missing = (agent: string): CheckFinding => ({
        ...where,
        rule: "run-skill-missing",
        purpose,
        skill,
        agent,
      });
      try {
        const agent = agentCatalog.agentSkills(hook.agent);
        const mapping = { purpose, skill };
        const [absent, locked] = await Promise.all([
          missingSkills(dir, home, [{ ...mapping, agents: [agent] }]),
          lockedSkills(dir, home, [mapping], [agent]),
        ]);
        return [
          ...absent.map(({ agent }) => missing(agent)),
          ...locked.map((found) => ({
            ...where,
            ...found,
            rule: "run-skill-not-invocable" as const,
          })),
        ];
      } catch (error) {
        if (error instanceof UnknownAgentError) return [missing(hook.agent)];
        throw error;
      }
    }),
  );
  return findings.flat();
}

function issueReading(command: string, options: Options) {
  if (command === "debts") return { readDebtCache: true as const };
  if (command !== "add") return {};
  const { parent, "blocked-by": blockers = [] } = options;
  return {
    referencedIds: parent === undefined ? blockers : [parent, ...blockers],
  };
}

/**
 * The work of the project in `dir`; null for a folder without settings, which is no project. A
 * folder with settings only at the former place counts, so reading it reports the move.
 */
async function workAt(dir: string): Promise<Work | null> {
  const settingsFiles = await Promise.all(
    [contextFile, formerContextFile].map((file) => statOf(join(dir, file))),
  );
  if (settingsFiles.every((stats) => stats === null)) return null;
  const { settings, selection } = await settingsIn(dir);
  const work = () => workOf(dir, workStoreOf(dir, selection), settings);
  if (typeof selection !== "string") return work();
  const folder = await statOf(join(dir, selection));
  return folder?.isDirectory() ? work() : null;
}

async function runCommand(
  args: string[],
  waitRunner: Invocation["waitRunner"],
): Promise<number> {
  const { name, command, rest } = commandOf(args);
  const parsed = parseInvocation(command, rest);
  const { output, exitCode, diagnostics } = await command.run({
    open: () => openProject(name, parsed.options),
    workAt,
    stdin: readStdin,
    now: localMinute,
    waitRunner,
    texts: textsFor(process.env),
    ...parsed,
  });
  process.stdout.write(output);
  if (diagnostics) process.stderr.write(diagnostics);
  return exitCode;
}

function isEntryPoint(): boolean {
  const entry = process.argv[1];
  return (
    entry !== undefined &&
    realpathSync(entry) === fileURLToPath(import.meta.url)
  );
}

if (import.meta.main ?? isEntryPoint()) {
  runCli(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      process.stderr.write(
        `${cliName}: ${error instanceof Error ? error.message : String(error)}\n`,
      );
      process.exitCode = 1;
    },
  );
}
