import {
  cliName,
  editorMarker,
  name,
} from "../../../cross-cutting/product.model/index.ts";
import type { StageNumber } from "../../../cross-cutting/stage.model/index.ts";
import type { PipelineFindingRule } from "../../../logic/pipeline.contract/index.ts";
import type { Risk } from "../../../logic/scale.contract/index.ts";
import type {
  DebtState,
  Delivery,
  FindingOf,
  FindingRule,
  WorkItemType,
} from "../../../logic/work.contract/index.ts";
import type {
  AgentState,
  CaptureKind,
  Pulse,
  StartMode,
  TalkReason,
} from "../../ui-facade.contract/index.ts";
import type { StarState } from "../map/model.ts";
import type {
  ChipKey,
  Progress,
  RowState,
  TabKey,
  Triage,
} from "../requirements/model.ts";
import type { HostIdentity, HostPhrases } from "./host.ts";

// English texts of the editor, the source of every other language (.claude/rules/ui.md).

/** The host's names of the agents it starts, as roles and `agents.list` name them. */
const AGENT_NAMES: ReadonlyMap<string, string> = new Map([
  ["claude", "Claude"],
  ["codex", "Codex"],
  ["antigravity", "Antigravity"],
  ["agy", "Antigravity"],
]);

export const agentName = (agent: string): string =>
  AGENT_NAMES.get(agent) ?? agent;

/** The phrases for the host, in English. */
function phrasesOf(host: HostIdentity): HostPhrases {
  return host.kind === "plugin"
    ? pluginPhrases(host.name, host.command)
    : serverPhrases(host.name);
}

function pluginPhrases(host: string, command: string): HostPhrases {
  return {
    name: host,
    runner: host,
    runnerLabel: host,
    inRunner: `in ${host}`,
    fromRunner: `from ${host}`,
    runState: `${host}'s state of the run`,
    inTabs: `in ${host}'s tabs`,
    inTerminalTabs: `in ${host}'s terminal tabs`,
    starter: "this plugin",
    inEditor: `in ${host}'s editor`,
    sourceControl: `${host}'s Source Control`,
    failed: `The plugin ran into an error; its log in ${host} names the cause.`,
    checkHost: `Check that the ${name} plugin is active in ${host}, then open this editor again.`,
    readLogAndReopen: `Look at the plugin's log in ${host}, then open this editor again.`,
    reopenMarker: `Look at the plugin's log in ${host}, then open ${editorMarker} again.`,
    reopen: "Open this editor again.",
    ifItStays: `look at the plugin's log in ${host}`,
    settingsPlace: `${host} under Settings › Plugins › ${name}`,
    settingsName: "plugin settings",
    settingsFailed: "Plugin settings not usable",
    operatorSettings: "the plugin's operator settings",
    logName: "plugin log",
    openLog: "Open plugin log",
    readingLog: "Reading the plugin log …",
    emptyLog: "The plugin log has no entries.",
    openProject: `Open the project's workspace in ${host}, then this editor again.`,
    unlisted: (path) =>
      `${host} lists no workspace at ${path}, the folder the marker file names.`,
    unlistedNext: `Add the folder to ${host} as a project, or correct the marker file.`,
    agentsFailedNext: `If ${host} names a missing approval, approve ${name} in ${host} under Settings › Plugins; the list asks again at the next change of an agent.`,
    peekDenied: `Peek needs the approval to read terminals. Approve ${name} in ${host} under Settings › Plugins, then open the peek again.`,
    unknownAnswerNext: `Run "${command} plugin restart local.${name}", then open this editor again.`,
  };
}

function serverPhrases(host: string): HostPhrases {
  const reopen = "then open this view again.";
  const checkServer = `Check that ${cliName} ui still runs, ${reopen}`;
  return {
    name: host,
    runner: "The runner",
    runnerLabel: "Runner",
    inRunner: "in the runner",
    fromRunner: "from the runner",
    runState: "The runner's state of the run",
    inTabs: "in the runner's tabs",
    inTerminalTabs: "in the runner's terminal tabs",
    starter: name,
    inEditor: "in an editor",
    sourceControl: "source control",
    failed: `The request to ${name}'s server failed.`,
    checkHost: checkServer,
    readLogAndReopen: checkServer,
    reopenMarker: checkServer,
    reopen: checkServer,
    ifItStays: `check that ${cliName} ui still runs`,
    settingsPlace: `settings.json in ${name}'s folder of your user configuration`,
    settingsName: "user settings",
    settingsFailed: "User settings not usable",
    operatorSettings: "the operator's user settings",
    logName: "server log",
    openLog: "Open server log",
    readingLog: "Reading the server log …",
    emptyLog: "The server log has no entries.",
    openProject: `Open the project in ${host}, ${reopen}`,
    unlisted: (path) => `${host} lists no workspace at ${path}.`,
    unlistedNext: `Open the folder in ${host}, ${reopen}`,
    agentsFailedNext: "The list asks again at the next change of an agent.",
    peekDenied: "The runner does not allow reading this terminal.",
    unknownAnswerNext: `Restart ${cliName} ui, ${reopen}`,
  };
}

const findings: { [R in FindingRule]: (finding: FindingOf<R>) => string } = {
  "invalid-record": ({ message }) => message,
  "invalid-parent": ({ parent, type }) =>
    `${type} has an invalid parent ${parent}. Move the item or remove its parent.`,
  "unknown-blocker": ({ blocker }) =>
    `blocked_by names "${blocker}", which the work store does not list. Correct the id or remove it.`,
  "unknown-ref": ({ ref }) =>
    `refs names "${ref}", which points to no document and no decision. Name a Markdown file under docs/, such as docs/brief.md, or a decision as ADR-NNNN.`,
  "unknown-debt": ({ debt }) =>
    `pays names "${debt}", which is no debt of the work store. Correct the id or remove pays.`,
  "blocker-cycle": ({ members }) =>
    `blocked_by entries of ${members.join(", ")} block each other in a cycle. Remove entries until none of them waits on itself.`,
  "unknown-line-prefix": ({ line, criterion, prefixes }) =>
    `Line "${line}" under criterion "${criterion}" has no known prefix. Start it with ${prefixes.map((prefix) => `"- ${prefix}:"`).join(", ")}.`,
  "too-many-criteria": ({ count, limit }) =>
    `${count} criteria, more than ${limit}. Split the entry along its behaviours.`,
  "debt-without-trigger": ({ triggers }) =>
    `The debt names no trigger, so it reaches no agent. Set trigger: to any of ${triggers.join(", ")}.`,
  "read-debt-without-paths": () =>
    "Trigger read needs the files whose reading shows the debt. Set paths: to their globs, or drop read.",
};

const textsWith = (h: HostPhrases) => ({
  pipelines: {
    tab: "Pipelines",
    title: "Pipelines",
    loading: "Reading pipelines, steps and agents …",
    errorTitle: "Pipelines unreadable",
    pipelineLabel: "Choose pipeline",
    pipelineFile: (file: string) => `pipeline file ${file}`,
    unusable:
      "This pipeline cannot be used, so who works its steps cannot be edited.",
    coordinator: "Coordinator",
    fixStep: (step: string) => `${step} · on findings`,
    stepFile: (file: string) => `step file ${file}`,
    sharedWith: (pipelines: string[]) =>
      `also in pipeline ${pipelines.join(", ")}; a change reaches it too`,
    agentLabel: "Agent",
    modelLabel: "Model",
    effortLabel: "Effort",
    runnerDefault: (agent: string) => `Default (${agent})`,
    agentDefault: "agent's default",
    notInstalled: (agent: string) => `${agent} (not installed)`,
    noEffort: (agent: string) =>
      `${agent} takes no effort; its model carries the level`,
    agentsFailed: "Installed agents unknown",
    effortWithoutModel: (name: string) =>
      `${name}: an effort needs a model. Pick a model or clear the effort.`,
    save: "Save",
    saving: "Saving …",
    reset: "Discard changes",
    saved: (files: string[]) => `Saved to ${files.join(", ")}.`,
    saveFailed: "Not saved",
    emptyWhy:
      "A pipeline names the steps a run takes and who works each. The operator creates one; it shows here.",
  },
  runs: {
    tab: "Runs",
    title: "Runs",
    loading: "Reading runs …",
    loadingStatus: "Reading run status …",
    loadingTasks: "Reading tasks …",
    emptyTitle: "No run in this project yet.",
    emptyHint: "Runs of this project appear here, the newest ten.",
    errorTitle: "Runs unreadable",
    errorNext: "Fix the cause, then read again.",
    readAgain: "Read again",
    requestFailed: `${h.failed} ${h.checkHost}`,
    runningTitle: "In progress",
    noneRunning: "No run is running.",
    finishedTitle: "Finished",
    noneFinished: "No run has ended yet.",
    allRuns: "All runs",
    closeRun: "Close run",
    tasksDone: (done: number, total: number) => `${done} of ${total} done`,
    started: (start: string) => `Started ${start}`,
    dateTime: (at: {
      year: string;
      month: string;
      day: string;
      time: string;
    }) => `${at.year}-${at.month}-${at.day} ${at.time}`,
    state: {
      running: "running",
      finished: "finished",
      stopped: "stopped",
      unknown: "unknown",
      unreadable: `${h.runnerLabel} unreadable`,
    },
    merged: "merged",
    runUnder: (ancestor: string, count: number) =>
      `${ancestor} · ${count} ${count === 1 ? "work item" : "work items"}`,
    runMixed: (first: string, more: number) => `${first} + ${more} more`,
    pointsTitle: "Worker points",
    actionsTitle: "Hook actions",
    loadingActions: "Loading hook actions…",
    noActions: "No hooks have started an action for this run.",
    actionsError: "Hook actions could not be read. Check the saved actions.",
    actionStatus: {
      running: "Running",
      succeeded: "Succeeded",
      failed: "Failed",
      aborted: "Aborted",
      wait_exceeded: "Wait exceeded",
    },
    actionExit: (code: number | null) =>
      code === null ? "Exit code unavailable" : `Exit code ${code}`,
    abortedAgentHook:
      "The agent hook ended without a result. Check the session output.",
    abortedAction:
      "Unknown result. Check whether the sandbox stopped the process.",
    pointsHint: "You can turn a point into work by hand.",
    loadingPoints: "Loading worker points…",
    noPoints: "No worker has recorded a choice or action for this run.",
    pointsError:
      "Could not read worker points. Check the cause and reopen Runs.",
    choice: "Choice to confirm",
    action: "Action for you",
    pointReason: (reason: string) => `Reason: ${reason}`,
    tasksTitle: "Tasks",
    noTasks: "The run holds no task.",
    tasksOrder: `Work item · step, in the order the run was planned; state ${h.fromRunner}.`,
    task: {
      waiting: "waiting",
      running: "running",
      done: "done",
      failed: "failed",
    },
    tasksLabel: "Tasks",
    doneOf: (done: number, total: number) => `${done} of ${total}`,
    tasksHint: "done",
    pipelineLabel: "Pipeline",
    coordinatorHint: "its coordinator runs it",
    placeLabel: "Works in",
    inWorktree: "its own worktree",
    inCheckout: "the checkout",
    runLabel: "Run",
    runHint: h.inRunner,
    showTerminal: "Show terminal",
    terminalHint:
      "Brings the coordinator's tab to the front. Steer the run there.",
    terminalNotFocused: `${h.runner} did not move to the terminal; another view took the focus. Try again.`,
    merge: "Merge",
    merging: "Merging …",
    mergeHint: "Merges the run's branch into the branch it started from",
    closeToMerge:
      "Every task is done. Close the coordinator's terminal, then merge.",
    mergeDone: (branch: string, base: string) =>
      `Merged ${branch} into ${base}.`,
    conflict: (branch: string, base: string) =>
      `${branch} conflicts with ${base}`,
    conflictNext: (base: string) =>
      `Nothing changed. Merge into ${base} by hand and resolve these files.`,
    runUnknown: (run: string) =>
      `${h.runner} no longer knows the run ${run}, for example after a restart, so the state of its tasks is gone.`,
    runUnreadable: (cause: string) =>
      `${h.runState} is unreadable: ${cause} The page asks again in 5 s.`,
    titlesUnreadable: (cause: string) => `Titles not read: ${cause}`,
    actionFailed: (action: string) => `${action} failed`,
  },
  nativeRuns: {
    unreadable: "Status unreadable",
    unknown: (run: string) =>
      `The runner no longer knows run ${run}, so the state of its tasks is gone.`,
    statusFailed: (cause: string) =>
      `The run status could not be read: ${cause} The view tries again in 5 s.`,
    tasksOrder: "Work item · step, in the order the run was planned.",
    runHint: "Runner ID",
    terminalNotFocused:
      "The coordinator’s terminal did not come to the front. Try again.",
    runnerAnswered: (code: string, cause: string) =>
      `The runner answered ${code}: ${cause}`,
    earlier: (title: string) => `Move ${title} earlier`,
    later: (title: string) => `Move ${title} later`,
    on: (label: string) => `${label}: on`,
    off: (label: string) => `${label}: off`,
  },
  compose: {
    open: "Compose run",
    title: "Compose run",
    loading: "Reading work items …",
    offerLabel: "Offer",
    search: "Search  /",
    searchLabel: "Search the offer by title or ID",
    tasks: "Stories and bugs",
    debts: "Debts",
    todos: "Todos",
    someChosen: (n: number, of: number) => `${n} of ${of}`,
    blocked: "blocked",
    bug: "bug",
    due: (day: string) => `due ${day}`,
    noOffers:
      "Nothing to start: the work store holds no open story, bug, todo or debt.",
    noHits: (query: string) => `No work item matches "${query}".`,
    clearSearch: "Clear search",
    picksTitle: "Selection",
    picksOrder: "Order of work",
    reorderHint: "Drag the grip or use the arrow keys",
    noPicks: "No work item chosen yet.",
    noPicksTitle: "Work items appear here in the order the run works them.",
    noPicksHint: "Tick them in the offer; each new one goes to the end.",
    grip: (title: string) => `Move ${title}`,
    remove: (title: string) => `Remove ${title}`,
    dropped: (count: number) =>
      count === 1
        ? "1 work item of the last start can no longer be chosen"
        : `${count} work items of the last start can no longer be chosen`,
    beyondCap: "beyond the cap",
    without: (steps: string[]) => `without ${steps.join(", ")}`,
    stepsPerItem: "Steps per work item:",
    stepAll: (step: string) => `${step}: all`,
    stepSome: (step: string, n: number, of: number) => `${step}: ${n} of ${of}`,
    stepAllLabel: (step: string, all: boolean) =>
      all
        ? `Turn step ${step} off for all work items`
        : `Turn step ${step} on for all work items`,
    chipLabel: (step: string, title: string) => `Step ${step} for ${title}`,
    pipelineTitle: "Pipeline",
    pipelineLabel: "Choose pipeline",
    steps: (steps: string[]) => `Steps: ${steps.join(", ")}`,
    worktree: "Work in a worktree",
    worktreeHint: "Preset from your run settings.",
    parallel: "Parallel",
    parallelHint:
      "Work items that do not wait for each other get a run each, with a worktree and branch of its own, merged one by one. Runs that change the same files can conflict at the merge.",
    paramsTitle: "Parameters",
    change: "Change",
    collapse: "Collapse",
    noTags: "No limit, each step with its own model and effort",
    setupsTitle: "Model and effort per step",
    setupsHint:
      "They apply to this run only; the page Pipelines changes them for good.",
    tagSetup: (step: string, model: string, effort: string) =>
      `${step}: ${[model, effort].filter((part) => part !== "").join(" · ") || "agent's default"}`,
    setupEffort: (step: string) =>
      `${step}: effort needs a model. Enter one or clear the effort.`,
    max: "Max work items",
    tagMax: (max: string) => `max ${max}`,
    numberInvalid: "Max takes a whole number from 1.",
    counts: (items: number, steps: [string, number][]) =>
      [
        items === 1 ? "1 work item" : `${items} work items`,
        ...steps.map(([step, n]) => `${step} ${n}`),
      ].join(" · "),
    previewTitle: "This starts",
    runCount: (count: number) =>
      count === 1 ? "1 run" : `${count} runs side by side`,
    inCheckout: (branch: string) => `This checkout · ${branch}`,
    runItems: (run: string) => `Work items of ${run}, in order`,
    unreviewed: (titles: string[]) => `Without review: ${titles.join(", ")}`,
    checkAgain: "Check again",
    preTitle: "Preconditions",
    preOk: "met",
    preMissing: "missing",
    checking: "Checking the preconditions …",
    preMet: (count: number) => (count === 1 ? "1 met" : `all ${count} met`),
    preMoreMet: (count: number) => `${count} more met`,
    preShow: "Show",
    preHide: "Hide",
    pipelineValid: (pipeline: string) => `Pipeline ${pipeline} is valid`,
    pipelineBroken: (pipeline: string) => `Pipeline ${pipeline}`,
    canRun: (id: string) => `${id} can run`,
    cannotRun: (id: string) => `${id} cannot run here`,
    obstacle: {
      closed: "No open story, bug, todo or debt has this id.",
      delivery: (delivery: string) =>
        `It is ${delivery}; a run starts only for an open story or bug.`,
      blocked: (by: string[]) =>
        `It is blocked by ${by.join(", ")}. List its blockers before it.`,
      disposition: (disposition: string) =>
        `Marked ${disposition}; a run starts only once it is ready.`,
      outside: "The frontier leaves it out.",
    },
    // What to do about an obstacle of the selection, after its cause.
    obstacleNext: {
      closed: "Remove it from the selection.",
      delivery: "Remove it from the selection.",
      blocked: "",
      disposition: "Change its disposition or remove it from the selection.",
      outside: "Remove it from the selection.",
    },
    finding: {
      "unknown-step": (step: string) =>
        `names the step "${step}", for which no step file exists. Add the file or name an existing step.`,
      "wrong-kind": (step: string, kind: string, place: "steps" | "fix") =>
        place === "fix"
          ? `names "${step}" as its fix step, but that step has kind ${kind}. Name a step of kind fix.`
          : `lists "${step}" among its steps, but that step has kind fix, which only fix takes. Name it under fix, or list a build or verify step.`,
      "unknown-dep": (step: string, dep: string) =>
        `step "${step}" waits for "${dep}", which is no step of the pipeline. Correct the id or remove it from deps.`,
      "duplicate-step": (step: string) =>
        `step id "${step}" is used more than once. Give each step an id of its own.`,
      "round-step-id": (step: string) =>
        `step "${step}" has an id like a task of a fix round, fix or ending in -<number>, so run advance would miscount the rounds. Rename the step.`,
      "dep-cycle": (steps: string[]) =>
        `the steps ${steps.join(", ")} wait for each other in a cycle. Remove one of their deps.`,
      "missing-pipeline": () =>
        "The project has no pipeline file. Run init, which writes it and its missing steps.",
    } satisfies Record<PipelineFindingRule, unknown>,
    missing: (count: number) =>
      `Start blocked: ${count === 1 ? "1 precondition is missing" : `${count} preconditions are missing`}.`,
    checkFailed: "Start blocked: the preconditions are unreadable.",
    cancel: "Cancel",
    start: "Start run",
    startMany: "Start runs",
    starting: "Starting …",
    errorTitle: "Start failed",
    runnerAnswered: (code: string, cause: string) =>
      `${h.runner} answered ${code}: ${cause}`,
    offerErrorTitle: "Offer unreadable",
    // The read view of an offered entry, beside the offer or in its place in a narrow pane.
    read: {
      open: (title: string) => `Read ${title}`,
      region: (title: string) => `${title}, read only`,
      back: "Back",
      close: "Close reader",
      editor: "Open in editor",
      loading: "Reading file …",
      errorTitle: "File unreadable",
      errorHint:
        "The work item's text could not be read. Check its file and read again; the message is below.",
      retry: "Read again",
      emptyTitle: "No text yet",
      emptyHint:
        "The work item has no text below its title. Write it in the editor.",
      editorTitle: "Not opened in the editor",
      taskOpen: "open",
      taskDone: "done",
    },
  },
  memory: {
    loadFailed: (cause: string) =>
      `${cause} The editor opened as on the first start; your next change replaces the entry.`,
    saveFailed: (cause: string) => `The editor's state was not saved: ${cause}`,
  },
  skillFiles: {
    installed: "installed",
    missing: "not installed",
    installedHead: `Installed by ${name}`,
    missingNote: "The operator asks before installing bundled skills.",
    installTitle: `Install ${name}’s skills?`,
    installNote: `${name} creates these files before starting.`,
    updateTitle: `Update ${name}’s skills?`,
    updateNote: `This version of ${name} brings changed skills.`,
    removeTitle: `Remove ${name}’s skills?`,
    removeNote: "These files will be removed. Your own files stay.",
    conflictTitle: "A file of yours is in the way",
    conflictNote: "Rename or move this path, then try again.",
    added: "new",
    changed: "changed",
    deleted: "deleted",
    edited: "You changed this file. It stays as it is unless you select it.",
    overwrite: "Overwrite my changes",
    deleteEdited: "Remove my changed file",
    installStart: "Install and start",
    updateStart: "Update and start",
    skipUpdate: "Start without updating",
    remove: "Remove skills",
    removeConfirm: "Remove",
    removed: "Skills removed.",
    cancel: "Cancel",
    close: "Close",
    worktree: "New worktree",
    loadFailed:
      "Skill files could not be read. Check the project and try again.",
  },
  appearance: {
    title: "Appearance",
    theme: "Theme",
    language: "Language",
    system: "System",
    light: "Light",
    dark: "Dark",
    browser: "Browser",
    de: "German",
    en: "English",
    saving: "Saving…",
    failed: (cause: string) =>
      `Could not save appearance. ${cause} Check the server and try again.`,
    linkInvalid: "This link is incomplete or no longer valid.",
    openFailed: (cause: string) =>
      `Could not open the views. ${cause} Open the current link printed by oxo ui.`,
  },
  agentPreferences: {
    title: "Agents",
    scope: "All projects",
    operator: "Operator",
    companion: "Companion",
    coach: "Coach",
    agent: "Agent",
    model: "Model",
    effort: "Effort",
    defaultAgent: "Single-session default",
    watched: "Watched session’s agent",
    inherited: "Agent default",
    lock: "Choose a companion agent to set its model and effort. Otherwise the companion uses the watched agent without overrides.",
    help: "These settings apply to all projects. Empty model and effort fields use the agent’s single-session defaults. Effort needs a model.",
    place: (file: string | null) =>
      `Other settings: ${file ?? h.settingsPlace}.`,
    save: "Save",
    saving: "Saving…",
    saved: "Saved",
    cancel: "Cancel",
    retry: "Reload",
    error: (cause: string) =>
      `Agent settings: ${cause} Check the values and access to the settings, then try again.`,
  },
  settings: {
    withWorktree: "Worktree",
    withoutWorktree: "Without worktree",
    worktreeDetail:
      "Each run gets a branch of its own, which you merge. Without it, runs work directly in this checkout, one at a time.",
    worktreeScope: "Applies to you in this project, not to the team.",
    tab: "Settings",
    loading: "Reading project settings …",
    error: "Could not read the project settings",
    errorNext: `Correct the file or check the ${h.logName}, then read the settings again.`,
    retry: "Read again",
    empty: "Set up this project",
    uninitialized:
      "This project uses the defaults. Choose stages, gates and skills with the operator to see them here.",
    setup: "Set up with operator",
    stageProgress: (reached: number, chosen: number) =>
      `${reached} of ${chosen} done`,
    verifyCount: (count: number) =>
      `${count} verify ${count === 1 ? "command" : "commands"}`,
    gateSummary: (verify: string, merge: string) =>
      `${verify} · Merge approval: ${merge}`,
    skillCount: (count: number) =>
      `${count} ${count === 1 ? "assignment" : "assignments"}`,
    pipelineCount: (count: number) =>
      `${count} ${count === 1 ? "pipeline" : "pipelines"}`,
    noPipelines: "No pipelines configured.",
    purpose: "Purpose",
    skill: "Skill",
    createPipeline: "Create pipeline",
    backend: "Backend",
    localBackend: "Local",
    size: "Size",
    risk: "Risk",
    unset: "Undetermined",
    risks: { low: "Low", medium: "Medium", high: "High" } satisfies Record<
      Risk,
      string
    >,
    stages: "Stages",
    stage: (number: StageNumber, name: string) => `${number}. ${name}`,
    stageNames: {
      1: "North Star",
      2: "Sizing",
      3: "Factory decision",
      4: "Architecture",
      5: "Stack",
      6: "Principles, gates and rule packages",
    } satisfies Record<StageNumber, string>,
    noStages: "No stages selected.",
    reached: "Done",
    open: "Open",
    start: "Start stage",
    startStage: (stage: string) => `Start stage ${stage}`,
    stageUnavailable: (number: StageNumber) =>
      `Stage ${number} is no longer open. Reopen Settings to see the current stages.`,
    gates: "Gates",
    noGates: "No gates configured.",
    merge: (pipeline: string) => `Merge approval · ${pipeline}`,
    mergeModes: { auto: "Automatic", human: "Manual" },
    noSkills: "No skills mapped.",
    starting: "Starting operator…",
    started: "Operator started.",
    launchFailed: "The operator could not start.",
    launchNext: `Check ${h.operatorSettings} and try again.`,
    typeYourself: (command: string) =>
      `The agent starts this skill only from a single typed line, and this line is too long for that. Open an agent session in the project and type: ${command}`,
  },
  start: {
    title: "Start",
    open: "Start",
    openHint: "Opens the start actions",
    close: "Close",
    cancel: "Cancel",
    // The start button says what it starts.
    go: {
      pipeline: "Start run",
      single: "Start session",
      talk: "Start session",
    } satisfies Record<StartMode | "talk", string>,
    // The prompt a talk opens with while its setting is empty.
    talkPrompts: {
      "ready-for-human": (id: string) =>
        `${id}: What information do you need from me?`,
      "needs-info": (id: string) =>
        `${id}: Which questions are open? Go through them with me.`,
      "needs-triage": (id: string) =>
        `${id}: Help me decide what happens with it.`,
      raw: (id: string) => `${id} is still raw. Work it out with me.`,
    } satisfies Record<TalkReason, (id: string) => string>,
    starting: "Starting …",
    modeLabel: "What to start",
    modes: {
      pipeline: "Pipeline",
      single: "Session",
    } satisfies Record<StartMode, string>,
    directChange: {
      label: "Direct change",
      hint: "Start an operator session to make a direct change to the project.",
    },
    stage: {
      label: "Stage",
      hint: "Open Settings to start an open project stage.",
    },
    pipelineTitle: "Pipeline",
    pipelinesLoading: "Reading pipelines and agents …",
    pipelinesEmpty:
      "No pipeline is configured. Choose Session or add a pipeline on the Pipelines page.",
    pipelinesNext: "Check the pipeline files and reopen Start.",
    pipelinesFailed: "Pipelines not readable",
    coordinator: "Coordinator",
    stepsLabel: "Steps of the pipeline",
    setup: (model: string | null, effort: string | null) =>
      `${model ?? "default model"} · ${effort ?? "default effort"}`,
    unusable:
      "This pipeline cannot be used. Check its configuration and reopen Start.",
    agentsFailed: "Agents not readable",
    stepOn: (step: string) => `Run step ${step}`,
    fixStep: (step: string) => `${step} · on findings`,
    noEffort: (agent: string) =>
      `${agent} takes no effort; its model carries the level`,
    worktree: "Create worktree",
    checking: "Checking the preconditions …",
    checksFailed: "Preconditions cannot be checked",
    blocked: (ids: string[]) =>
      `Open dependencies block this item: ${ids.join(", ")}. Finish them before starting the run.`,
    met: (n: number) => `${n} more met.`,
    notBuilt: (delivery: string) =>
      `It is ${delivery}; a run without a build step starts only for a built entry.`,
    agentLabel: "Agent",
    modelLabel: "Model",
    effortLabel: "Effort",
    agentDefault: "agent's default",
    showOptions: (field: string) => `Show suggestions for ${field}`,
    templateLabel: "Prompt template",
    templateSetting: "Start session (setting)",
    templateStep: (step: string, pipeline: string) =>
      `Step ${step} of pipeline ${pipeline}`,
    noTemplates: "No template readable. Write the prompt yourself.",
    templatesFailed: "Step templates not readable",
    settingsFailed: h.settingsFailed,
    promptLabel: "Prompt",
    lockPipelinesLoading: "Waiting for the pipelines …",
    lockPipelinesFailed: "Without readable pipelines no run starts.",
    lockChecking: "Waiting for the preconditions …",
    lockChecksFailed: "The preconditions cannot be checked.",
    lockMissing: (n: number) =>
      n === 1
        ? "One precondition is missing."
        : `${n} preconditions are missing.`,
    lockNoStep: "Tick at least one step.",
    lockStepEffort: (step: string) =>
      `${step}: effort needs a model. Enter one or clear the effort.`,
    lockAgentsLoading: "Waiting for the agents …",
    lockAgentsFailed: "Without readable agents no session starts.",
    lockNoAgent: "No agent installed.",
    lockTalkLoading: "Waiting for the settings …",
    lockSettingsLoading: "Waiting for the templates …",
    lockEffort: "Effort needs a model: enter one or clear the effort.",
    lockPrompt: "The prompt is empty.",
    noAgent: `${h.runner} lists no agent ${h.starter} starts. Install one and reopen the dialog.`,
    retryStart: "Resolve the cause, then try starting again here.",
    errorTitle: "Not started",
    runnerAnswered: (code: string, cause: string) =>
      `${h.runner} answered ${code}: ${cause}`,
    startedRun: (pipeline: string, id: string) =>
      `Started a run with pipeline ${pipeline} over ${id}.`,
    startedSession: (agent: string, id: string) =>
      `Started a session with ${agent} for ${id}, in a new tab.`,
    toRuns: "To the Runs",
    sessionsFailed: (reason: string) =>
      `Single sessions not read, their badges may be missing. ${reason}`,
    dismiss: "Dismiss notice",
    requestFailed: `${h.failed} Reopen the dialog.`,
    // The herdr app's pane (story portable-views/130-native-forms): the start is a view of its own.
    paneEmpty: "No entry to start",
    paneEmptyWhy:
      "A start begins at an entry: choose Start on an entry in the List, and its start shows here.",
    toList: "To the List",
  },
  workStates: {
    loading: "Reading the work store …",
    emptyTitle: "No work in this project yet.",
    emptyText:
      "Epics, features and stories will appear here once the project has a work store. Setup creates it with you.",
    setup: "Set up",
    errorTitle: "Work store unreadable",
    errorText: `${name} could not read the work of this project. Fix the file named below or look into the ${h.logName}, then read again.`,
    retry: "Read again",
    readingAgain: "Reading again …",
    log: h.openLog,
    openingLog: h.readingLog,
    emptyLog: h.emptyLog,
    actionFailed: "The action failed. Try again.",
    noItemsTitle: "No work items yet.",
    noItemsText: (workDir: string, contextFile: string) =>
      `Work items are read from ${workDir}/, the work root named in ${contextFile}. They appear here as soon as the first one exists.`,
    openContext: (contextFile: string) => `Open ${contextFile}`,
    openingContext: (contextFile: string) => `Opening ${contextFile} …`,
  },
  requestErrorTitle: "The list could not be loaded.",
  requestErrorNext: h.readLogAndReopen,
  workspaceErrorTitle: "It is unclear which project this editor shows.",
  noFocusedWorkspace: `${h.name} shows no workspace.`,
  noFocusedWorkspaceNext: h.openProject,
  ambiguousWorkspace: (count: number, name: string, branch: string) =>
    `${h.name} lists ${count} workspaces named "${name}" on branch "${branch}", so the focused project is unclear.`,
  ambiguousWorkspaceNext: (marker: string) =>
    `Write the project's absolute folder into ${marker} and open it again.`,
  unlistedWorkspace: h.unlisted,
  unlistedWorkspaceNext: h.unlistedNext,
  markerErrorTitle: "The marker file could not be read.",
  notInEditor: `This page runs only as ${h.name}'s editor for the marker file.`,
  markerErrorNext: (marker: string) => `Open ${marker} in ${h.name} again.`,
  kinds: {
    epic: "Epic",
    feature: "Feature",
    story: "Story",
    bug: "Bug",
    todo: "Todo",
    debt: "Debt",
  } satisfies Record<WorkItemType | "debt", string>,
  requirements: {
    native: {
      emptyWhy:
        "Epics, features, stories and bugs appear here as soon as the work store has entries.",
      unreadableNext:
        "Fix the cause shown below and read the work store again.",
      noWorkspace: "The project has no space in the app.",
      unexpectedAction: (kind: string) =>
        `The action returned "${kind}". Check the project settings.`,
      open: "Open",
      dueFormat: "YYYY-MM-DD",
      pending: "Sending …",
    },
    tabsLabel: "Entries",
    tabs: {
      tree: "Tree",
      todos: "Todos",
      debts: "Debts",
    } satisfies Record<TabKey, string>,
    search: "Search  /",
    searchLabel: "Search the tree by title or ID, key /",
    chipsLabel: "Filters",
    chips: {
      next: "Next",
      waiting: "Waiting",
      bugs: "Bugs",
      review: "◎ Review open",
    } satisfies Record<ChipKey, string>,
    chipHint: "Filters the tree, a second click clears the filter",
    signal: {
      quiet: (count: number) =>
        count === 1
          ? "1 notice from the check or git"
          : `${count} notices from the check or git`,
      error: (count: number) =>
        count === 1
          ? "1 error from the check or git"
          : `${count} errors from the check or git`,
    },
    create: "New",
    createHint: "Capture an idea, bug, debt or todo",
    noMatch: "No entry matches the search and filter.",
    empty: {
      tree: 'No open entry in the tree. Capture one with "New".',
      todos: 'No open todo. Add one with "New".',
      debts: 'No debt. Capture one with "New".',
    } satisfies Record<TabKey, string>,
    row: {
      treeLabel:
        "Requirements tree. Arrows move and fold, Home and End jump, Enter opens the file.",
      state: {
        todo: "open",
        doing: "in progress",
        done: "done",
        blocked: "waiting",
        raw: "not specified",
        wontfix: "dropped",
      } satisfies Record<RowState, string>,
      next: (state: string) => `next, ${state}`,
      progress: {
        criteria: (done: number, total: number) =>
          `${done} of ${total} criteria ticked`,
        units: (done: number, total: number) => `${done} of ${total} delivered`,
      } satisfies Record<
        Progress["kind"],
        (done: number, total: number) => string
      >,
      triage: {
        "needs-triage": "Triage",
        "needs-info": "Question open",
        "ready-for-human": "for you",
      } satisfies Record<Triage, string>,
      review: "◎ Review open",
      unmet: "Unmet",
      waitsFor: (slug: string) => `waits for ${slug}`,
      bug: "Bug",
      due: (date: string) => `due ${date}`,
      noDue: "no date",
      size: (size: string) => `size ${size}`,
      debtState: {
        open: "open",
        accepted: "accepted",
        paid: "paid",
        superseded: "superseded",
      } satisfies Record<DebtState, string>,
      expand: "Expand",
      collapse: "Collapse",
      finished: (count: number) => `✓ ${count}`,
      showFinished: (count: number) =>
        count === 1
          ? "Show 1 finished entry"
          : `Show ${count} finished entries`,
      hideFinished: (count: number) =>
        count === 1
          ? "Hide 1 finished entry"
          : `Hide ${count} finished entries`,
      finishedEntries: (count: number) =>
        count === 1 ? "✓ 1 finished entry" : `✓ ${count} finished entries`,
      openHint: `A click opens the file ${h.inEditor}`,
    },
    check: {
      title: (errors: number, warnings: number) =>
        `The check reports ${errors === 1 ? "1 error" : `${errors} errors`} and ${warnings === 1 ? "1 warning" : `${warnings} warnings`}`,
      hint: "A click on a message opens the file.",
      failed: "The check of the work store failed",
      severity: { error: "Error", warning: "Warning" },
      findings,
    },
    uncommitted: {
      title: (count: number, workDir: string) =>
        count === 1
          ? `1 uncommitted file under ${workDir}/`
          : `${count} uncommitted files under ${workDir}/`,
      hint: `${name} commits nothing. The button opens ${h.sourceControl}, or closes it if it is open.`,
      show: "Show Source Control",
      failed: "Uncommitted files not counted",
    },
    detailsFailed: "Findings and uncommitted files not read",
    failed: {
      open: (id: string) => `${id} not opened`,
      done: (id: string) => `${id} not marked done`,
      sourceControl: "Source Control not opened",
    },
    capture: {
      title: "Capture new",
      description: `Idea, bug and debt start an agent session in a new tab, with the prompt from the ${h.settingsName}.`,
      label: "One line",
      placeholder: "The idea, the error or the debt",
      kinds: {
        idea: "Idea",
        bug: "Bug",
        debt: "Debt",
      } satisfies Record<CaptureKind, string>,
      todo: "Create todo …",
      cancel: "Cancel",
      failed: "Agent session not started",
    },
    settingFault: {
      promptEmpty: (setting: string) =>
        `The setting ${setting} is empty. Fill it in with a prompt that holds {text} in ${h.settingsPlace}.`,
      promptWithoutText: (setting: string) =>
        `The setting ${setting} holds no {text}, so what you typed would be lost. Add {text} in ${h.settingsPlace}.`,
      notText: (setting: string) =>
        `The setting ${setting} is no text. Correct it in ${h.settingsPlace}.`,
      unknownAgent: (setting: string, value: string, known: string[]) =>
        `The setting ${setting} is "${value}", expected one of ${known.join(", ")}. Correct it in ${h.settingsPlace}.`,
      effortWithoutModel: (effort: string, model: string) =>
        `The setting ${effort} is set but ${model} is empty: an effort needs a model. Fill in ${model} or empty ${effort} in ${h.settingsPlace}.`,
    },
    markDone: "Done",
    markDoneHint: "Marks the todo done, commits nothing",
    todoForm: {
      title: "Create todo",
      description: `Creates a todo in the work store with the source ${name}. ${name} commits nothing.`,
      work: "Work",
      workPlaceholder: "What needs to be done?",
      due: "Due",
      dueHint: "The day from which it is due.",
      when: "When",
      whenPlaceholder: "Which event does it wait for?",
      whenHint: "Without Due: resubmitted in 182 days.",
      measures: "Measures",
      measuresHint: "One line per measure, may stay empty.",
      cancel: "Cancel",
      submit: "Create",
      failed: "Todo not created",
    },
    move: "Move",
    moveHint: "Gives the entry a new ID, also renames",
    moveForm: {
      title: "Move or rename",
      newId: "New ID",
      newIdHint: `The subtree moves along, and every blocked_by, pays and refs naming it follows. Mentions in running text stay as they are. ${name} commits nothing.`,
      cancel: "Cancel",
      submit: "Move",
      failed: "Not moved",
    },
    remove: "Delete",
    removeHint: "Deletes the entry with its subtree, asks first",
    removeForm: {
      title: "Delete?",
      goes: (count: number) =>
        count === 1 ? "This entry goes" : `Goes with it: ${count} entries`,
      hint: `Deleting takes the subtree along and is refused while a blocked_by points at it. ${name} commits nothing.`,
      debtHint:
        "Deleting a debt is also refused while a pays or refs names it.",
      cancel: "Cancel",
      submit: "Delete",
      failed: "Not deleted",
    },
    requestFailed: `${h.failed} ${h.reopenMarker}`,
  },
  shell: {
    work: "Work",
    pages: "Pages",
    back: "Back to parent",
    crumbs: "Location",
    waiting: "waiting for you",
    waitingHint: "Agents wait for your answer. Opens Runs.",
    project: "Project",
    skills: "Skills",
    agents: "Agents",
    operator: "Operator",
    operatorHint:
      "Answers questions about the project and makes changes with you.",
  },
  evolution: {
    title: "Evolution",
    coach: "Coach",
    hint: "Reviews past runs and proposes improvements.",
    loading: "Reading evolution settings …",
    setup: "Evolution is off. Set up with operator.",
    pending: (file: string) =>
      `${file} awaits your answer. Reply in the coach’s terminal.`,
    starting: "Starting coach …",
    started: "Coach started.",
    failed: "Coach could not start.",
    next: "Check the project settings and runner, then try again.",
    off: "Off",
    "on-demand": "On demand",
    "after-run": "After each merged run",
    threshold: (n: number) => (n === 1 ? "After 1 item" : `After ${n} items`),
    autonomy: (n: number) => `Autonomy level ${n}`,
    level: {
      2: "The coach proposes changes. You decide.",
      3: "The coach can adopt better agent, model or effort settings after measurement. You decide on other changes.",
    },
  },
  companion: {
    title: "Companion",
    hint: "Watches a running session and flags problems for you.",
    intro:
      "A second agent reads the session's transcript and the project records after each turn and tells only you what does not fit. It costs about as much as the operator.",
    consent: "When you start it, you allow it to read both.",
    question: "Which session should the companion watch?",
    onlyHere: "Only sessions in this project are shown.",
    loading: "Reading the running sessions …",
    readFailed: "Running sessions not readable",
    readNext: "Read the sessions again.",
    readAgain: "Read again",
    emptyTitle: "No session running",
    emptyText:
      "No agent session is open in a terminal of this project. Start the operator to discuss your project. Its session then appears here, and you can add a companion.",
    startOperator: "Start operator",
    start: "Start companion",
    starting: "Starting companion …",
    startedBeside: (session: string) =>
      `Companion started in a terminal beside “${session}”.`,
    startedInTab: (session: string) =>
      `Companion started in a tab of its own, because ${h.name} could not open it beside “${session}”. It watches the session from there.`,
    launchFailed: "The companion could not start.",
    sessionEnded: "The session has ended, or no agent runs in it any more.",
    sessionEndedNext: "Choose a running session and try again.",
    requestFailed: h.failed,
    // A start that timed out may still have opened the terminal.
    launchNext: `Check ${h.inRunner} whether a companion opened beside the session. If none did, try again.`,
  },
  board: {
    open: "Open",
    active: "In progress",
    done: "Done",
    older: "Show older",
    period: "Done since",
    periods: {
      today: "Done: today",
      week: "Done: this week",
      all: "Done: all",
    },
    none: "No cards",
    all: "All features",
    scope: "Epic / Feature",
    epic: "Whole epic",
    loading: "Reading the board…",
    empty: "No stories or bugs yet",
    plan: "Plan your first work with the operator. Each story appears here as a card.",
    operator: "Operator",
    error: "Cannot read the board",
    retry: "Read again",
    next: "Check the cause and read again.",
    waiting: "Agent waiting for your answer",
    merge: "Merge missing",
    stopped: "Run stopped before completion",
    failed: "Run stopped after a failed task",
    unknown: "Run no longer available",
    unmet: "Review unmet",
    review: "Review pending",
    info: "Missing information",
    triage: "Needs triage",
    ready: "Ready to start",
    talk: "Needs a talk first",
    notStarted: "Not begun",
    checked: "Completed",
    running: "Running",
    missing: (name: string) => `Pipeline “${name}” does not exist`,
    needs: (n: number) => (n === 1 ? "1 needs you" : `${n} need you`),
    selected: (n: number) => `${n} selected`,
    progress: (n: number, total: number) => `${n} of ${total}`,
    blocked: (names: string) => `Blocked by ${names}`,
    minutes: (n: number) => `for ${n} min`,
    keys: "Shift+→ start or merge · Space select · Enter details",
    alone: (name: string) => `“${name}” needs a talk first. Drag it alone.`,
    together: (name: string) => `Blocked by “${name}”. Drag both together.`,
    untilMerge: (name: string) => `Blocked by “${name}” until it is merged`,
    untilDone: (name: string) => `Blocked by “${name}” until it is done`,
    busy: (names: string[]) =>
      `Without a worktree only one run works at a time. Now: ${names.map((name) => `“${name}”`).join(", ")}.`,
    opensTalk: "Opens a talk. The card stays in Open.",
    mixed: (n: number) => `One run for ${n} cards. Asks for the pipeline.`,
    starts: (n: number, name: string) =>
      n === 1
        ? `Starts with ${name}`
        : `Starts one run for ${n} cards with ${name}`,
    onlyFinished: "Only finished runs go to Done",
    delivered: "Already delivered",
    aboutToStart: "About to start. Undo is on the card.",
    mergeGroup: "Merges the whole group into the base branch",
    mergeRun: "Merges into the base branch",
    locked: "The run has begun. Tell its coordinator in the terminal.",
    unfinished: "Not finished yet",
    chooseGroup: "Which pipeline for this group?",
    undo: "Undo",
    cancel: "Cancel",
    cancelled: "Start cancelled. Back in Open.",
    countdown: (n: number) => `Starts in ${n} s`,
    startError: (cause: string) => `Not started: ${cause}`,
    started: (id: string) => `Run started: ${id}`,
    pipeline: "Pipeline",
    unset: "Use default",
    pending: "Sending…",
    bug: "Bug",
    unavailable: "Duration unavailable",
    reload: "Restart the plugin to load board data.",
  },
  views: {
    board: "Board",
    label: "View",
    map: "Map",
    list: "List",
  },
  /**
   * What a mod gallery's entry shows when it was copied without the command line. The entry carries
   * its own copy of these texts, which a test compares with them.
   */
  setupNote: {
    title: `${name} is not installed yet`,
    run: "In a terminal of this app, in your project's folder, run:",
    install: `npm install -g ${name}`,
    init: `${cliName} init`,
    open: `Then open "${name}" in the command palette.`,
  },
  /** A host's own pane that shows the views natively, such as a mod of a desktop app. */
  pane: {
    starting: `Starting ${cliName} ui for this project …`,
    connecting: `Connecting to ${cliName} ui …`,
    connected: `Connected to ${cliName} ui`,
    retry: "Try again",
    noProject: "This space's folder lies in no Git repository.",
    noProjectNext:
      "Open the pane in a space whose folder is a project, or change the space's folder.",
    remote:
      "This space runs on another machine; the pane serves projects on this computer only.",
    remoteNext: "Open the pane in a space on this computer.",
    notInstalled: `The pane does not know how to start ${cliName} ui.`,
    notInstalledNext: `Run ${cliName} init in a terminal of this app, then try again.`,
    startFailed: `${cliName} ui could not be started.`,
    startFailedNext: `Run ${cliName} init in a terminal of this app again, then try again.`,
    ended: `${cliName} ui ended before it served the project.`,
    endedNext: "Fix the cause its last lines name, then try again.",
    silent: `${cliName} ui started but printed no address.`,
    silentNext: "End its terminal with the command below, then try again.",
    noAnswer: `${cliName} ui does not answer.`,
    noAnswerNext: "End its terminal with the command below, then try again.",
    failed: "The pane ran into an unexpected error.",
    failedNext: "Try again; the detail below names the cause.",
    pending: `This view is not drawn in this pane yet; a later version of ${name} brings it here.`,
    loadingView: "Loading this view …",
    viewFailed: "This view could not read its data.",
    viewFailedNext: "Try again; the detail above names the cause.",
  },
  /** The host's names of the agents it starts, as the map shows them; a name it does not know stands as it is. */
  agentName,
  /** An agent whose kind the host does not name. */
  unknownAgent: "Agent",
  map: {
    reviewSign: "◎ Review open",
    // The head's button walks the stars that await their review.
    reviewsOpen: (count: number) =>
      count === 1 ? "◎ 1 review open" : `◎ ${count} reviews open`,
    reviewsHint: "Jumps to the next star with an open review",
    // The head's button on a cut feature.
    composeRunHint: "Composes a run of this feature's open stories",
    // The badge of a star with an agent at work on it, and a door's count of agents below it.
    badge: {
      /** What works at a star where no run's task puts the agent. */
      session: "Session",
      live: (what: string, state: string | null) =>
        state === null ? what : `${what} · ${state}`,
      agents: (count: number) => (count === 1 ? "1 agent" : `${count} agents`),
      failed: (reason: string) =>
        `Workers of runs not read: ${reason} The map asks again at the next change of an agent; if this stays, ${h.ifItStays}.`,
    },
    focusFailed: (agent: string, reason: string) =>
      `Location of "${agent}" unknown, its logo may sit wrong. ${reason}`,
    // The list of the workspace's agents that stand at no star.
    agents: {
      title: "Agents",
      count: (count: number) => `Agents ${count}`,
      hint: "Agents in this workspace without a work item on the map: expand or collapse",
      loading: "Loading agents …",
      empty: `No agent without a work item. Agents you start ${h.inRunner} appear here.`,
      untitled: "Untitled agent",
      noTerminal: `${h.runner} names no terminal, peek not possible`,
      failed: (reason: string) =>
        `Agents not read: ${reason} ${h.agentsFailedNext}`,
    },
    kinds: { project: "Project", epic: "Epic", feature: "Feature" },
    caption: (done: number, total: number, next: number) =>
      `${done} of ${total} done · ${next} next`,
    reached: (total: number) => `All ${total} done · goal reached`,
    empty:
      "Nothing planned at this level yet. Its stories and features appear here.",
    back: "Back",
    backArrow: "← ",
    crumbs: "Levels",
    crumbSep: "›",
    cut: "…",
    field: (title: string) => `Map ${title}`,
    ring: (done: number, total: number) => `${done} of ${total}`,
    /** What a star tells besides its title, one part after another: id, delivery, blocked, ring, … */
    tip: (parts: string[]) => parts.join(" · "),
    deliveries: {
      open: "open",
      built: "built",
      verified: "verified",
      unmet: "unmet",
      accepted: "accepted",
    } satisfies Record<Delivery, string>,
    starLabel: (title: string, tip: string) => `${title} · ${tip}`,
    errorTitle: "The map could not be drawn.",
    unknownBlocker: (item: string, blocker: string) =>
      `${item} lists ${blocker} as a blocker, but that work item is missing from the work store.`,
    missingLevel: (level: string) =>
      `The work store has no epic or feature named ${level}.`,
    invalidLevel: (level: string, type: string) =>
      `${level} is a ${type}. A map level needs an epic or feature.`,
    errorNext:
      "Fix the work item the message names, then open this editor again.",
    horizontal: "Horizontal",
    motion: "Motion",
    reload: "Reload",
    reloading: "Reloading…",
    refreshInterval: "Refresh interval",
    refreshOff: "Off",
    refreshSeconds: (seconds: number) => `${seconds} s`,
    trackerEmpty:
      "The issue tracker has no work items. Add an issue and reload the map.",
    // The pulse controls behind the head's button "Pulse controls".
    pulse: {
      button: "Pulse controls",
      eyebrow: "Pulse",
      title: "Rhythm of the lanes",
      fields: {
        length: { label: "Length", unit: "px" },
        speed: { label: "Speed", unit: "px/s" },
        gap: { label: "Gap", unit: "px" },
        core: { label: "Core", unit: "px" },
        glow: { label: "Glow", unit: "px" },
        opacity: { label: "Opacity", unit: "" },
      } satisfies Record<keyof Pulse, { label: string; unit: string }>,
      range: (min: number, max: number) => `${min} to ${max}`,
      longerThanGap: "Length at most the gap",
      reset: "Reset",
      close: "Close",
    },
    // Shown while the keyboard is on a star.
    keys: "Arrows: next star · Enter: open · Esc: close, one level up · Double-click the field: rest position",
    saveFailed: (reason: string) => `Setting not saved: ${reason}`,
    // The host's state of an agent, sign and word; the colour only repeats it.
    agentState: {
      working: "● working",
      waiting: "? waiting for you",
      blocked: "! blocked",
      done: "✓ done",
    } satisfies Record<AgentState, string>,
    // The read-only peek into a terminal.
    peek: {
      open: "Peek",
      openHint: "Shows the last lines of the terminal without switching tabs",
      title: (name: string) => `Peek: ${name}`,
      loading: "Loading the last lines …",
      empty: "The terminal has not printed anything yet.",
      denied: h.peekDenied,
      errorTitle: "Terminal not read",
      errorNext: `Close the peek and open it again, or switch to the terminal ${h.inTabs}.`,
      toTerminal: "To terminal",
      close: "Close",
      lines: "Last lines of the terminal, read-only",
    },
    // The node panel of a selected star.
    node: {
      label: (title: string) => `Node ${title}`,
      states: {
        closed: "done",
        free: "free",
        blocked: "blocked",
      } satisfies Record<StarState, string>,
      progress: (done: number, total: number) =>
        `${done} of ${total} criteria ticked`,
      waitsFor: (names: string[]) =>
        names.length === 0
          ? "held for you by its disposition"
          : `waits for ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`}`,
      frees: (titles: string[]) => `frees: ${titles.join(", ")}`,
      open: "Open",
      openHint: `Opens the file ${h.inEditor}`,
      openFailed: (id: string) => `${id} did not open.`,
      close: "Close",
      terminal: "Show terminal",
      terminalHint: `Brings the agent's terminal to the front ${h.inRunner}`,
      terminalFailed: `The terminal did not come to the front. Switch to it ${h.inTerminalTabs}.`,
      terminalNotFocused: `${h.runner} did not move to the terminal; another view took the focus. Try again.`,
    },
    unknownAnswer: (method: string) =>
      `plugin.request ${method}: the worker answered in a shape this editor does not know. ${h.unknownAnswerNext}`,
    requestFailed: `${h.failed} ${h.reopen}`,
  },
});

export type Texts = ReturnType<typeof textsWith>;

export function englishTexts(host: HostIdentity): Texts {
  return textsWith(phrasesOf(host));
}
