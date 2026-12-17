import {
  cliName,
  name as productName,
} from "../../../cross-cutting/product.model/index.ts";
import { projectStages } from "../../../cross-cutting/stage.model/index.ts";
import type {
  CoachStart,
  EvolutionFinding,
} from "../../../logic/evolution.contract/index.ts";
import type { Edit } from "../../../logic/migration.contract/index.ts";
import type {
  MergeSkillStart,
  PipelineFinding,
} from "../../../logic/pipeline.contract/index.ts";
import type {
  TaskOutcome,
  WorkerEvent,
} from "../../../logic/runner.contract/index.ts";
import type {
  Growth,
  ScaleFinding,
  ScaleStatus,
} from "../../../logic/scale.contract/index.ts";
import type {
  StageFinding,
  StageStatus,
} from "../../../logic/stages.contract/index.ts";
import type {
  DebtSize,
  DebtTrigger,
  Finding,
  ItemPipeline,
} from "../../../logic/work.contract/index.ts";

type ContextVersionFinding = {
  rule: "project-settings-schema-version";
  severity: "error";
  id: string;
  file: string;
  version: string | null;
  expected: number;
  newer: boolean;
};

type RunSkillFinding = {
  rule: "run-skill-not-invocable";
  severity: "warning";
  id: string;
  file: string;
  purpose: string;
  hook?: true;
  skill: string;
  skillFile: string;
};

type MissingRunSkillFinding = {
  rule: "run-skill-missing";
  severity: "warning";
  id: string;
  file: string;
  purpose: string;
  hook?: true;
  skill: string;
  agent: string;
};

/** A finding `check` reports: of the work tree, of a pipeline file, or of the project settings. */
export type CheckFinding =
  | Finding
  | PipelineFinding
  | ScaleFinding
  | StageFinding
  | EvolutionFinding
  | ContextVersionFinding
  | {
      rule: "retired-deliver-skill";
      severity: "warning";
      id: string;
      file: string;
    }
  | (ItemPipeline & { rule: "unknown-item-pipeline"; severity: "error" })
  | MissingRunSkillFinding
  | RunSkillFinding;
type CheckRule = CheckFinding["rule"];
type CheckFindingOf<R extends CheckRule> = Extract<CheckFinding, { rule: R }>;

// The texts the CLI shows people. English is the source: every other language has the same keys.
// Keys and enum values stay English in every language (docs/domain-model.md, "Language").

export type Texts = {
  frontierEmpty: string;
  noFindings: string;
  severity: Record<CheckFinding["severity"], string>;
  /** Cause and next step of a finding, per rule. */
  findings: { [R in CheckRule]: (finding: CheckFindingOf<R>) => string };
  /** The first line of `status`: size and risk of the project. */
  scale: (scale: Pick<ScaleStatus, "size" | "risk">) => string;
  stageStatus: (stage: StageStatus) => string;
  nextStage: (stage: StageStatus) => string;
  criteria: (ticked: number, total: number) => string;
  blockedBy: (ids: string[]) => string;
  noUnits: string;
  todoOpen: string;
  todoDone: (done: string | null) => string;
  due: (due: string) => string;
  size: (size: DebtSize) => string;
  trigger: (triggers: DebtTrigger[]) => string;
  built: (id: string, sha: string) => string;
  verified: (id: string, sha: string, verifier: string) => string;
  changes: (id: string, sha: string, verifier: string) => string;
  /** Heads the numbered criteria of `show`. */
  criteriaHeading: string;
  /** Heads the run report of `show`. */
  runReportHeading: string;
  /** `criterion` ticked a criterion and wrote a line with this prefix below it. */
  criterionTicked: (id: string, number: number, prefix: string) => string;
  /** `criterion` opened a criterion and wrote an unmet line below it. */
  criterionOpened: (id: string, number: number) => string;
  /** The run `run start` created, then one line per task. */
  runStarted: (items: string[], runId: string, folder: string) => string;
  /** The coordinator `run start` started, after the tasks. */
  runCoordinator: (handle: string) => string;
  /** `run advance` found the item verified. */
  runDone: (story: string) => string;
  /** `run advance` added a fix round, then one line per task. */
  runFixRound: (story: string, round: number, limit: number) => string;
  /** `run advance` decided nothing: tasks of the item are still open, then one line per task. */
  runTasksOpen: (story: string) => string;
  /** `run advance` added nothing: the latest round's verify task has not completed. */
  runRoundOpen: (story: string, round: number) => string;
  /** `run advance` found a fix round without code change, then one line per open criterion. */
  runNoProgress: (story: string, round: number) => string;
  /** `run advance` reached the limit, then one line per open criterion. */
  runLimitReached: (story: string, limit: number) => string;
  /** `run defer` committed the end report. */
  runDeferred: (story: string, file: string, commit: string) => string;
  runFinished: (story: string, file: string, commit: string) => string;
  /** `run ready` found no ready task. */
  runReadyNone: (runId: string) => string;
  /** `run dispatch` started a worker on the task. */
  runWorkerStarted: (taskId: string) => string;
  /** `run wait` heard nothing before its timeout. */
  runWaitTimedOut: (runId: string) => string;
  uiServing: (project: string, address: string, token: string) => string;
  /** `run wait`: one line per piece of news. */
  runWorkerEvent: (event: WorkerEvent) => string;
  /** `run complete` or `run fail` reported the task. */
  runTaskReported: (taskId: string, outcome: TaskOutcome) => string;
  /** `run ask` put the question to the coordinator. */
  runAsked: (questionId: string) => string;
  runNeedsUser: (item: string) => string;
  /** `run answer` answered the worker's question. */
  runAnswered: (questionId: string) => string;
  /** `run merge` merged the run's branch. */
  runMerged: (branch: string, base: string, commit: string) => string;
  /** `run merge` found a conflict, then one line per file. */
  runMergeConflict: (branch: string, base: string) => string;
  /** What a merge did about the coach, below the merge's line. */
  coachAfterMerge: (coach: CoachStart) => string;
  /** `run advance` left the run's branch unmerged for the merge skill, below the done line. */
  runMergeSkill: (start: MergeSkillStart) => string;
  /** `evolve` started a coach session. */
  coachStarted: (terminal: string) => string;
  noTodos: string;
  /** `messages` found no run of the runner that lists the item. */
  noRunsOf: (item: string) => string;
  /** `messages`: the user typed nothing into the task's session. */
  noUserMessages: string;
  /** `messages`: the runner could not read the task's session. */
  userMessagesUnavailable: (reason: string) => string;
  /** Marks a todo whose due day has come. */
  dueMarker: string;
  /** `add` or `todo add` wrote a new record. */
  added: (id: string) => string;
  todoFinished: (id: string, done: string) => string;
  /** `edit` replaced title and text. */
  edited: (id: string) => string;
  /** `set` wrote a fact, its value as written. */
  factSet: (id: string, fact: string, value: string) => string;
  /** `unset` removed a fact. */
  factRemoved: (id: string, fact: string) => string;
  moved: (id: string, to: string) => string;
  /** `remove` deleted a record nothing names. */
  removed: (id: string) => string;
  /** `remove` deleted a record, then one line per entry that still names it. */
  removedNamed: (id: string) => string;
  /** One change of migrate, per kind. */
  migrateEdit: {
    [K in Edit["edit"]]: (edit: Extract<Edit, { edit: K }>) => string;
  };
  migrateNothing: string;
  migratePlanned: (files: number) => string;
  migrated: (files: number) => string;
};

export const en: Texts = {
  frontierEmpty: "The frontier is empty.",
  noFindings: "No findings.",
  severity: { error: "error", warning: "warning" },
  findings: {
    "invalid-record": ({ message }) => message,
    "invalid-parent": ({ parent, type, allowed }) =>
      allowed.length === 0
        ? `${type} has parent ${parent}. Remove the parent from this item.`
        : `${type} has an invalid parent ${parent}. Move it under a readable ${allowed.join(", ")} or remove the parent.`,
    "unknown-blocker": ({ blocker }) =>
      `blocked_by names "${blocker}", which the work store does not list. Correct the id or remove it.`,
    "unknown-item-pipeline": ({ name }) =>
      `No pipeline "${name}". Set pipeline to an existing name or unset it.`,
    "unknown-ref": ({ ref }) =>
      `refs names "${ref}", which points to no document and no decision. Name a Markdown file under docs/, such as docs/architecture.md, or a decision as ADR-NNNN.`,
    "unknown-debt": ({ debt }) =>
      `pays names "${debt}", which is no debt of the work store. Correct the id or remove pays.`,
    "blocker-cycle": ({ members }) =>
      `blocked_by entries of ${members.join(", ")} block each other in a cycle. Remove entries until none of them waits on itself.`,
    "unknown-line-prefix": ({ line, criterion, prefixes }) =>
      `line "${line}" under criterion "${criterion}" has no known prefix. Start it with ${prefixLines(prefixes)}.`,
    "too-many-criteria": ({ count, limit, type }) =>
      `${count} criteria, more than ${limit}. Split the ${type} along its behaviours.`,
    "debt-without-trigger": ({ triggers }) =>
      `the debt names no trigger, so it reaches no agent. Set trigger: to any of ${triggers.join(", ")}.`,
    "read-debt-without-paths": () =>
      "trigger read needs the files whose reading shows the debt. Set paths: to their globs, or drop read.",
    "unknown-step": ({ step, stepFile }) =>
      `names the step "${step}", whose file ${stepFile} is missing. Write it, name an existing step, or run init, which writes the missing starter steps build, verify and fix.`,
    "wrong-kind": ({ step, kind, place }) =>
      place === "fix"
        ? `names "${step}" as its fix step, but that step has kind ${kind}. Name a step of kind fix.`
        : `lists "${step}" among its steps, but that step has kind fix, which only fix takes. Name it under fix, or list a build or verify step.`,
    "unknown-dep": ({ step, dep }) =>
      `step "${step}" waits for "${dep}", which is no step of the pipeline. Correct the id or remove it from deps.`,
    "duplicate-step": ({ step }) =>
      `lists the step "${step}" more than once, so deps cannot tell them apart. List each step once.`,
    "round-step-id": ({ step }) =>
      `step "${step}" has an id like a task of a fix round, fix or ending in -<number>, so run advance would miscount the rounds. Rename the step.`,
    "dep-cycle": ({ steps }) =>
      `the steps ${steps.join(", ")} wait for each other in a cycle, so no run can order them. Remove one of their deps.`,
    "missing-pipeline": () =>
      "the project has no pipeline file. Run init, which writes it and its missing steps.",
    "project-settings-schema-version": ({ version, expected, newer }) =>
      newer
        ? `schemaVersion is ${version}, but this release supports ${expected}. Upgrade ${productName} to a release that supports ${version}.`
        : `${version === null ? "schemaVersion is missing" : `schemaVersion is ${version}`}. Set "schemaVersion": ${expected} at the top level, keep the other settings, and run ${cliName} check again.`,
    "retired-deliver-skill": () =>
      'Replace skills.deliver with an agent hook in hooks. Set on to "run.ended", agent to the session agent and prompt to the former skill invocation. Remove skills.deliver.',
    "run-skill-missing": ({ purpose, skill, agent, hook }) =>
      hook
        ? `${purpose} starts "${skill}", but the agent ${agent} finds no SKILL.md for it. Install the skill for ${agent} or change the hook prompt.`
        : `skills maps ${purpose} to "${skill}", but the agent ${agent}, which starts ${purpose} in a run, finds no SKILL.md for it in its project, user or plugin skills, so a run cannot start it. Install the skill for ${agent}, or map ${purpose} to a skill every agent that starts it has.`,
    "run-skill-not-invocable": ({ purpose, skill, skillFile, hook }) =>
      hook
        ? `${purpose} starts "${skill}", but ${skillFile} sets disable-model-invocation: true. Change the hook prompt or allow model invocation in the skill.`
        : `skills maps ${purpose} to "${skill}", but ${skillFile} sets disable-model-invocation: true, so a run's agent cannot start it from its brief. Map ${purpose} to a skill the model may call, or remove that line from the skill.`,
    "invalid-setting": ({ key, value, allowed }) =>
      `${key} is ${value}. Write one of ${allowed.join(", ")}.`,
    "outgrown-size": ({ growth }) =>
      `the work tree has ${growthText(growth, { epics: "epics", features: "features", atMost: "at most" })}, more than size ${growth.size} expects. Check whether the project has grown and record a new size; the size stays as it is.`,
    "candidate-unknown-step": ({ step, stepFile }) =>
      `is a candidate for the step "${step}", whose file ${stepFile} is missing. Name the candidate after an existing step.`,
    "candidate-changes-kind": ({ from, to }) =>
      `changes kind from ${from} to ${to}. Keep the kind of the step; change one sentence of the brief or one of agent, model and effort.`,
    "candidate-several-changes": ({ changes }) =>
      `changes ${changes.join(", ")} at once. Keep one change: one sentence of the brief or one of agent, model and effort.`,
    "candidate-unchanged": ({ step }) =>
      `equals the live step "${step}". Make one change, or remove the candidate.`,
    "candidate-without-proposal": ({ step }) =>
      `is missing beside the candidate for the step "${step}". Write the pattern with its evidence, the change and the measure that would show it, or remove the candidate.`,
    "canary-on-verify-step": ({ step }) =>
      `runs a canary of the verify step "${step}", which never runs as canary: its verdicts would judge the items that measure it. Remove the line canary; the user decides the candidate on the evidence of the proposal.`,
    "canary-without-candidate": ({ candidateFile }) =>
      `runs a canary without a candidate: ${candidateFile} is missing. A canary runs the candidate of a step; remove the line canary, or write the candidate.`,
    "invalid-canary": ({ key, value }) =>
      key === "canary"
        ? `canary is ${value ?? "empty"}. Write the day the canary started as YYYY-MM-DD.`
        : key === "share"
          ? `share is ${value ?? "missing"}. Write share: <n>, a whole number from 2: one in n items of the step runs the candidate.`
          : key === "items"
            ? `items is ${value ?? "missing"}. Write items: <n>, a whole number from 1: the coach asks once n candidate items ran without a regression.`
            : `bound is ${value || "missing"}. Write bound: <regression>, on the measures of the proposal: a regression beyond it ends the canary as rejected.`,
    "invalid-history-line": ({ line, text }) =>
      `line ${line} "${text}" is no answer. Write <date> <proposal> promoted|rejected <reason>, the date as YYYY-MM-DD.`,
    "unknown-autonomy": ({ value }) =>
      `autonomy is ${value}. Write 2 (the coach proposes, the user decides) or 3 (the coach promotes a candidate of agent, model or effort that measures better on its canary); without the key the level is 2.`,
    "rounds-without-target": () =>
      `starts without its target. Write target: <the measures that pass> as the first line, then one line per round.`,
    "invalid-round-line": ({ line, text }) =>
      `line ${line} "${text}" is no round. Write <date> <proposal> promoted|rejected <measures of both groups>, the date as YYYY-MM-DD.`,
    "too-many-rounds": ({ rounds, limit }) =>
      `holds ${rounds} rounds, more than ${limit}. A level-3 series stops after ${limit} rounds: show the user the summary of every round and remove the file.`,
    "unknown-evolution": ({ value }) =>
      `evolution is ${value}. Write "off", "on-demand", "after-run" or {"threshold": <items>}; without the key the project does not evolve.`,
    "evolution-threshold-without-number": ({ value }) =>
      `evolution is ${value}, a threshold without a number of items. Write {"threshold": <items>} with a whole number from 1, such as {"threshold": 5}.`,
    "invalid-stages": ({ value }) =>
      `stages is ${value}. Write a list of distinct stage numbers from ${projectStages[0]} to ${projectStages[projectStages.length - 1]}, such as [1, 2, 4].`,
  },
  scale: ({ size, risk }) =>
    [
      size === null ? "no size" : `size ${size}`,
      ...(risk === null ? [] : [`risk ${risk}`]),
    ].join(", "),
  stageStatus: ({ number, reached }) =>
    `Stage ${number}: ${reached ? "done" : "open"}`,
  nextStage: ({ number, effectiveSkill }) =>
    `Stage ${number}: ${effectiveSkill.name}`,
  criteria: (ticked, total) => `criteria ${ticked}/${total}`,
  blockedBy: (ids) => `blocked by ${ids.join(", ")}`,
  noUnits: "no units",
  todoOpen: "open",
  todoDone: (done) => (done === null ? "done" : `done ${done}`),
  due: (due) => `due ${due}`,
  size: (size) => `size ${size}`,
  trigger: (triggers) => `trigger ${triggers.join(", ")}`,
  built: (id, sha) => `built ${id}: ${sha}`,
  verified: (id, sha, verifier) => `verified ${id}: ${sha} by ${verifier}`,
  changes: (id, sha, verifier) =>
    `changes asked on ${id}: ${sha} by ${verifier}`,
  criteriaHeading: "Criteria:",
  runReportHeading: "Run report:",
  criterionTicked: (id, number, prefix) =>
    `ticked criterion ${number} of ${id} with ${prefix}`,
  criterionOpened: (id, number) =>
    `opened criterion ${number} of ${id} with unmet`,
  runStarted: (items, runId, folder) =>
    `started ${items.join(" ")}: ${runId} in ${folder}`,
  runCoordinator: (handle) => `  coordinator ${handle}`,
  runDone: (story) => `done ${story}: verified`,
  runMergeSkill: ({ invocation, branch, base }) =>
    `left ${branch} unmerged; start the merge skill: ${invocation} branch ${branch} base ${base}`,
  runFixRound: (story, round, limit) =>
    `fix round ${round} of ${limit} for ${story}`,
  runTasksOpen: (story) =>
    `${story} waits for its open tasks; call run advance again once they completed:`,
  runRoundOpen: (story, round) =>
    `fix round ${round} of ${story} is still open`,
  runNoProgress: (story, round) =>
    `fix round ${round} of ${story} changed no code, open criteria for the user:`,
  runLimitReached: (story, limit) =>
    `limit reached for ${story}: ${limit} fix rounds, open criteria:`,
  runDeferred: (story, file, commit) =>
    `deferred ${story}: end report ${file} in ${commit}`,
  runFinished: (story, file, commit) =>
    `finished ${story}: end report ${file} in ${commit}`,
  runReadyNone: (runId) => `no task of ${runId} is ready`,
  runWorkerStarted: (taskId) => `started a worker on ${taskId}`,
  uiServing: (project, address, token) =>
    `Serving the views of ${project} at ${address}/#${token} until stopped (Ctrl+C).\n`,
  runWaitTimedOut: (runId) =>
    `no news of the workers of ${runId} yet; run wait again`,
  runWorkerEvent: (event) => {
    switch (event.kind) {
      case "finished":
        return `finished ${event.taskId}: ${event.summary}`;
      case "failed":
        return `failed ${event.taskId}: ${event.summary}`;
      case "asking":
        return `question ${event.questionId}${event.taskId === null ? "" : ` on ${event.taskId}`}: ${event.question}`;
      case "blocked":
        return `blocked${event.taskId === null ? "" : ` ${event.taskId}`}: ${event.summary}`;
    }
  },
  runTaskReported: (taskId, outcome) => `reported ${taskId} as ${outcome}`,
  runAsked: (questionId) =>
    `asked the coordinator (question ${questionId}); end your turn, the answer arrives as a message`,
  runNeedsUser: (item) => `reported question for ${item}`,
  runAnswered: (questionId) => `answered question ${questionId}`,
  runMerged: (branch, base, commit) =>
    `merged ${branch} into ${base}: ${commit}`,
  runMergeConflict: (branch, base) =>
    `${branch} conflicts with ${base}, which is unchanged. Merge it by hand and resolve these files:`,
  coachAfterMerge: (coach) => {
    switch (coach.outcome) {
      case "started":
        return `  coach session started: ${coach.terminal}`;
      case "not-due":
        return `  no coach session: evolution is ${coach.trigger}`;
      case "answer-pending":
        return `  no coach session: ${coach.file} waits for your answer`;
      case "refused":
        return `  no coach session: ${coach.reason}`;
    }
  },
  coachStarted: (terminal) => `coach session started: ${terminal}`,
  noTodos: "No todos.",
  noRunsOf: (item) => `No run of the runner lists ${item}.`,
  noUserMessages: "no messages of the user",
  userMessagesUnavailable: (reason) => `messages not available: ${reason}`,
  dueMarker: "DUE",
  added: (id) => `added ${id}`,
  todoFinished: (id, done) => `done ${id}: ${done}`,
  edited: (id) => `edited ${id}`,
  factSet: (id, fact, value) => `set ${fact} of ${id}: ${value}`,
  factRemoved: (id, fact) => `removed ${fact} of ${id}`,
  moved: (id, to) => `moved ${id} to ${to}`,
  removed: (id) => `removed ${id}`,
  removedNamed: (id) =>
    `removed ${id}; these entries still name it or its children, and check reports them. Change or remove each:`,
  migrateEdit: {
    "drop-key": ({ key, value }) => `drop ${key}: ${value}`,
    "rename-key": ({ from, to }) => `rename ${from} to ${to}`,
    "set-key": ({ key, value }) => `set ${key}: ${value}`,
    "drop-blocker": ({ blocker }) =>
      `drop ${blocker} from blocked_by: archived without units, it would never finish`,
    "drop-line": ({ line }) => `drop line "${line}"`,
    "add-line": ({ line, criterion }) =>
      `add "${line}" below criterion "${criterion}"`,
    move: ({ to }) => `move to ${to}`,
    delete: () => "delete",
  },
  migrateNothing: "Nothing to migrate.",
  migratePlanned: (files) =>
    `Dry run: ${files} files would change, nothing written.`,
  migrated: (files) =>
    `Migrated ${files} files. Review the diff, run check and commit.`,
};

/** The known prefixes as lines start with them: "- evidence:, - unmet:". */
export function prefixLines(prefixes: string[]): string {
  return prefixes.map((prefix) => `- ${prefix}:`).join(", ");
}

/** The words of a growth in one language. */
type GrowthWords = { epics: string; features: string; atMost: string };

/** The counts of a growth beyond the guide values, such as "2 epics (at most 0), 3 features". */
export function growthText(
  { epics, features }: Growth,
  words: GrowthWords,
): string {
  const part = ({ count, limit }: Growth["epics"], word: string) =>
    limit === null
      ? `${count} ${word}`
      : `${count} ${word} (${words.atMost} ${limit})`;
  return `${part(epics, words.epics)}, ${part(features, words.features)}`;
}

/** Cause and next step of a finding in these texts. */
export function messageOf(texts: Texts, finding: CheckFinding): string {
  const word = texts.findings[finding.rule] as (
    finding: CheckFinding,
  ) => string;
  return word(finding);
}
