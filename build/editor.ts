// Built by `npm run build:editor` from src/host/plugin-ui/editor.ts. Do not edit.
// src/cross-cutting/product.model/index.ts
const name = "oxolotl";
/** The extension of the settings files: the ProjectContext and every pipeline. */
const settingsExtension = ".json";
/** The folder for the project's settings, pipelines, steps and run reports at the project root. */
const configDir = `.${name}/`;
/** The ProjectContext file, relative to the project root. */
const contextFile = `${configDir}${name}${settingsExtension}`;
/**
* The marker file under configDir whose opening shows the plugin's editor. Empty, it means the
* project of the focused workspace; otherwise it holds the absolute folder of the project. `init`
* and the plugin's status-bar item create it empty.
*/
const editorMarker = `${configDir}plugin.oxo`;
// src/host/plugin-ui/texts/en.ts
/** The host's names of the agents it starts, as roles and `agents.list` name them. */
const AGENT_NAMES = /* @__PURE__ */ new Map([
	["claude", "Claude"],
	["codex", "Codex"],
	["antigravity", "Antigravity"],
	["agy", "Antigravity"]
]);
const agentName = (agent) => AGENT_NAMES.get(agent) ?? agent;
/** The phrases for the host, in English. */
function phrasesOf$1(host) {
	return host.kind === "plugin" ? pluginPhrases$1(host.name, host.command) : serverPhrases$1(host.name);
}
function pluginPhrases$1(host, command) {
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
		unlisted: (path) => `${host} lists no workspace at ${path}, the folder the marker file names.`,
		unlistedNext: `Add the folder to ${host} as a project, or correct the marker file.`,
		agentsFailedNext: `If ${host} names a missing approval, approve ${name} in ${host} under Settings › Plugins; the list asks again at the next change of an agent.`,
		peekDenied: `Peek needs the approval to read terminals. Approve ${name} in ${host} under Settings › Plugins, then open the peek again.`,
		unknownAnswerNext: `Run "${command} plugin restart local.${name}", then open this editor again.`
	};
}
function serverPhrases$1(host) {
	const reopen = "then open this view again.";
	const checkServer = `Check that oxo ui still runs, ${reopen}`;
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
		ifItStays: `check that oxo ui still runs`,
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
		unknownAnswerNext: `Restart oxo ui, ${reopen}`
	};
}
const findings$1 = {
	"invalid-record": ({ message }) => message,
	"invalid-parent": ({ parent, type }) => `${type} has an invalid parent ${parent}. Move the item or remove its parent.`,
	"unknown-blocker": ({ blocker }) => `blocked_by names "${blocker}", which the work store does not list. Correct the id or remove it.`,
	"unknown-ref": ({ ref }) => `refs names "${ref}", which points to no document and no decision. Name a Markdown file under docs/, such as docs/brief.md, or a decision as ADR-NNNN.`,
	"unknown-debt": ({ debt }) => `pays names "${debt}", which is no debt of the work store. Correct the id or remove pays.`,
	"blocker-cycle": ({ members }) => `blocked_by entries of ${members.join(", ")} block each other in a cycle. Remove entries until none of them waits on itself.`,
	"unknown-line-prefix": ({ line, criterion, prefixes }) => `Line "${line}" under criterion "${criterion}" has no known prefix. Start it with ${prefixes.map((prefix) => `"- ${prefix}:"`).join(", ")}.`,
	"too-many-criteria": ({ count, limit }) => `${count} criteria, more than ${limit}. Split the entry along its behaviours.`,
	"debt-without-trigger": ({ triggers }) => `The debt names no trigger, so it reaches no agent. Set trigger: to any of ${triggers.join(", ")}.`,
	"read-debt-without-paths": () => "Trigger read needs the files whose reading shows the debt. Set paths: to their globs, or drop read."
};
const textsWith$1 = (h) => ({
	pipelines: {
		tab: "Pipelines",
		title: "Pipelines",
		loading: "Reading pipelines, steps and agents …",
		errorTitle: "Pipelines unreadable",
		pipelineLabel: "Choose pipeline",
		pipelineFile: (file) => `pipeline file ${file}`,
		unusable: "This pipeline cannot be used, so who works its steps cannot be edited.",
		coordinator: "Coordinator",
		fixStep: (step) => `${step} · on findings`,
		stepFile: (file) => `step file ${file}`,
		sharedWith: (pipelines) => `also in pipeline ${pipelines.join(", ")}; a change reaches it too`,
		agentLabel: "Agent",
		modelLabel: "Model",
		effortLabel: "Effort",
		runnerDefault: (agent) => `Default (${agent})`,
		agentDefault: "agent's default",
		notInstalled: (agent) => `${agent} (not installed)`,
		noEffort: (agent) => `${agent} takes no effort; its model carries the level`,
		agentsFailed: "Installed agents unknown",
		effortWithoutModel: (name) => `${name}: an effort needs a model. Pick a model or clear the effort.`,
		save: "Save",
		saving: "Saving …",
		reset: "Discard changes",
		saved: (files) => `Saved to ${files.join(", ")}.`,
		saveFailed: "Not saved",
		emptyWhy: "A pipeline names the steps a run takes and who works each. The operator creates one; it shows here."
	},
	runs: {
		tab: "Runs",
		title: "Runs",
		loading: "Reading runs …",
		loadingStatus: "Reading run status …",
		loadingTasks: "Reading tasks …",
		emptyTitle: "No run in this project yet.",
		emptyHint: "Runs you start in this editor appear here, the newest ten.",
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
		tasksDone: (done, total) => `${done} of ${total} done`,
		started: (start) => `Started ${start}`,
		dateTime: (at) => `${at.year}-${at.month}-${at.day} ${at.time}`,
		state: {
			running: "running",
			finished: "finished",
			stopped: "stopped",
			unknown: "unknown",
			unreadable: `${h.runnerLabel} unreadable`
		},
		merged: "merged",
		runUnder: (ancestor, count) => `${ancestor} · ${count} ${count === 1 ? "work item" : "work items"}`,
		runMixed: (first, more) => `${first} + ${more} more`,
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
			wait_exceeded: "Wait exceeded"
		},
		actionExit: (code) => code === null ? "Exit code unavailable" : `Exit code ${code}`,
		abortedAgentHook: "The agent hook ended without a result. Check the session output.",
		abortedAction: "Unknown result. Check whether the sandbox stopped the process.",
		pointsHint: "You can turn a point into work by hand.",
		loadingPoints: "Loading worker points…",
		noPoints: "No worker has recorded a choice or action for this run.",
		pointsError: "Could not read worker points. Check the cause and reopen Runs.",
		choice: "Choice to confirm",
		action: "Action for you",
		pointReason: (reason) => `Reason: ${reason}`,
		tasksTitle: "Tasks",
		noTasks: "The run holds no task.",
		tasksOrder: `Work item · step, in the order the run was planned; state ${h.fromRunner}.`,
		task: {
			waiting: "waiting",
			running: "running",
			done: "done",
			failed: "failed"
		},
		tasksLabel: "Tasks",
		doneOf: (done, total) => `${done} of ${total}`,
		tasksHint: "done",
		pipelineLabel: "Pipeline",
		coordinatorHint: "its coordinator runs it",
		placeLabel: "Works in",
		inWorktree: "its own worktree",
		inCheckout: "the checkout",
		runLabel: "Run",
		runHint: h.inRunner,
		showTerminal: "Show terminal",
		terminalHint: "Brings the coordinator's tab to the front. Steer the run there.",
		terminalNotFocused: `${h.runner} did not move to the terminal; another view took the focus. Try again.`,
		merge: "Merge",
		merging: "Merging …",
		mergeHint: "Merges the run's branch into the branch it started from",
		closeToMerge: "Every task is done. Close the coordinator's terminal, then merge.",
		mergeDone: (branch, base) => `Merged ${branch} into ${base}.`,
		conflict: (branch, base) => `${branch} conflicts with ${base}`,
		conflictNext: (base) => `Nothing changed. Merge into ${base} by hand and resolve these files.`,
		runUnknown: (run) => `${h.runner} no longer knows the run ${run}, for example after a restart, so the state of its tasks is gone.`,
		runUnreadable: (cause) => `${h.runState} is unreadable: ${cause} The page asks again in 5 s.`,
		titlesUnreadable: (cause) => `Titles not read: ${cause}`,
		actionFailed: (action) => `${action} failed`
	},
	nativeRuns: {
		unreadable: "Status unreadable",
		unknown: (run) => `The runner no longer knows run ${run}, so the state of its tasks is gone.`,
		statusFailed: (cause) => `The run status could not be read: ${cause} The view tries again in 5 s.`,
		tasksOrder: "Work item · step, in the order the run was planned.",
		runHint: "Runner ID",
		terminalNotFocused: "The coordinator’s terminal did not come to the front. Try again.",
		runnerAnswered: (code, cause) => `The runner answered ${code}: ${cause}`,
		earlier: (title) => `Move ${title} earlier`,
		later: (title) => `Move ${title} later`,
		on: (label) => `${label}: on`,
		off: (label) => `${label}: off`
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
		someChosen: (n, of) => `${n} of ${of}`,
		blocked: "blocked",
		bug: "bug",
		due: (day) => `due ${day}`,
		noOffers: "Nothing to start: the work store holds no open story, bug, todo or debt.",
		noHits: (query) => `No work item matches "${query}".`,
		clearSearch: "Clear search",
		picksTitle: "Selection",
		picksOrder: "Order of work",
		reorderHint: "Drag the grip or use the arrow keys",
		noPicks: "No work item chosen yet.",
		noPicksTitle: "Work items appear here in the order the run works them.",
		noPicksHint: "Tick them in the offer; each new one goes to the end.",
		grip: (title) => `Move ${title}`,
		remove: (title) => `Remove ${title}`,
		dropped: (count) => count === 1 ? "1 work item of the last start can no longer be chosen" : `${count} work items of the last start can no longer be chosen`,
		beyondCap: "beyond the cap",
		without: (steps) => `without ${steps.join(", ")}`,
		stepsPerItem: "Steps per work item:",
		stepAll: (step) => `${step}: all`,
		stepSome: (step, n, of) => `${step}: ${n} of ${of}`,
		stepAllLabel: (step, all) => all ? `Turn step ${step} off for all work items` : `Turn step ${step} on for all work items`,
		chipLabel: (step, title) => `Step ${step} for ${title}`,
		pipelineTitle: "Pipeline",
		pipelineLabel: "Choose pipeline",
		steps: (steps) => `Steps: ${steps.join(", ")}`,
		worktree: "Create worktree",
		worktreeHint: "The run works in a new worktree on a branch of its own; without it, in this checkout on its current branch.",
		parallel: "Parallel",
		parallelHint: "Work items that do not wait for each other get a run each, with a worktree and branch of its own, merged one by one. Runs that change the same files can conflict at the merge.",
		paramsTitle: "Parameters",
		change: "Change",
		collapse: "Collapse",
		noTags: "No limit, each step with its own model and effort",
		setupsTitle: "Model and effort per step",
		setupsHint: "They apply to this run only; the page Pipelines changes them for good.",
		tagSetup: (step, model, effort) => `${step}: ${[model, effort].filter((part) => part !== "").join(" · ") || "agent's default"}`,
		setupEffort: (step) => `${step}: effort needs a model. Enter one or clear the effort.`,
		max: "Max work items",
		tagMax: (max) => `max ${max}`,
		numberInvalid: "Max takes a whole number from 1.",
		counts: (items, steps) => [items === 1 ? "1 work item" : `${items} work items`, ...steps.map(([step, n]) => `${step} ${n}`)].join(" · "),
		previewTitle: "This starts",
		runCount: (count) => count === 1 ? "1 run" : `${count} runs side by side`,
		inCheckout: (branch) => `This checkout · ${branch}`,
		runItems: (run) => `Work items of ${run}, in order`,
		unreviewed: (titles) => `Without review: ${titles.join(", ")}`,
		checkAgain: "Check again",
		preTitle: "Preconditions",
		preOk: "met",
		preMissing: "missing",
		checking: "Checking the preconditions …",
		preMet: (count) => count === 1 ? "1 met" : `all ${count} met`,
		preMoreMet: (count) => `${count} more met`,
		preShow: "Show",
		preHide: "Hide",
		pipelineValid: (pipeline) => `Pipeline ${pipeline} is valid`,
		pipelineBroken: (pipeline) => `Pipeline ${pipeline}`,
		canRun: (id) => `${id} can run`,
		cannotRun: (id) => `${id} cannot run here`,
		obstacle: {
			closed: "No open story, bug, todo or debt has this id.",
			delivery: (delivery) => `It is ${delivery}; a run starts only for an open story or bug.`,
			blocked: (by) => `It is blocked by ${by.join(", ")}. List its blockers before it.`,
			disposition: (disposition) => `Marked ${disposition}; a run starts only once it is ready.`,
			outside: "The frontier leaves it out."
		},
		obstacleNext: {
			closed: "Remove it from the selection.",
			delivery: "Remove it from the selection.",
			blocked: "",
			disposition: "Change its disposition or remove it from the selection.",
			outside: "Remove it from the selection."
		},
		finding: {
			"unknown-step": (step) => `names the step "${step}", for which no step file exists. Add the file or name an existing step.`,
			"wrong-kind": (step, kind, place) => place === "fix" ? `names "${step}" as its fix step, but that step has kind ${kind}. Name a step of kind fix.` : `lists "${step}" among its steps, but that step has kind fix, which only fix takes. Name it under fix, or list a build or verify step.`,
			"unknown-dep": (step, dep) => `step "${step}" waits for "${dep}", which is no step of the pipeline. Correct the id or remove it from deps.`,
			"duplicate-step": (step) => `step id "${step}" is used more than once. Give each step an id of its own.`,
			"round-step-id": (step) => `step "${step}" has an id like a task of a fix round, fix or ending in -<number>, so run advance would miscount the rounds. Rename the step.`,
			"dep-cycle": (steps) => `the steps ${steps.join(", ")} wait for each other in a cycle. Remove one of their deps.`,
			"missing-pipeline": () => "The project has no pipeline file. Run init, which writes it and its missing steps."
		},
		missing: (count) => `Start blocked: ${count === 1 ? "1 precondition is missing" : `${count} preconditions are missing`}.`,
		checkFailed: "Start blocked: the preconditions are unreadable.",
		cancel: "Cancel",
		start: "Start run",
		startMany: "Start runs",
		starting: "Starting …",
		errorTitle: "Start failed",
		runnerAnswered: (code, cause) => `${h.runner} answered ${code}: ${cause}`,
		offerErrorTitle: "Offer unreadable",
		read: {
			open: (title) => `Read ${title}`,
			region: (title) => `${title}, read only`,
			back: "Back",
			close: "Close reader",
			editor: "Open in editor",
			loading: "Reading file …",
			errorTitle: "File unreadable",
			errorHint: "The work item's text could not be read. Check its file and read again; the message is below.",
			retry: "Read again",
			emptyTitle: "No text yet",
			emptyHint: "The work item has no text below its title. Write it in the editor.",
			editorTitle: "Not opened in the editor",
			taskOpen: "open",
			taskDone: "done"
		}
	},
	memory: {
		loadFailed: (cause) => `${cause} The editor opened as on the first start; your next change replaces the entry.`,
		saveFailed: (cause) => `The editor's state was not saved: ${cause}`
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
		loadFailed: "Skill files could not be read. Check the project and try again."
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
		failed: (cause) => `Could not save appearance. ${cause} Check the server and try again.`,
		linkInvalid: "This link is incomplete or no longer valid.",
		openFailed: (cause) => `Could not open the views. ${cause} Open the current link printed by oxo ui.`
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
		place: (file) => `Other settings: ${file ?? h.settingsPlace}.`,
		save: "Save",
		saving: "Saving…",
		saved: "Saved",
		cancel: "Cancel",
		retry: "Reload",
		error: (cause) => `Agent settings: ${cause} Check the values and access to the settings, then try again.`
	},
	settings: {
		tab: "Settings",
		loading: "Reading project settings …",
		error: "Could not read the project settings",
		errorNext: `Correct the file or check the ${h.logName}, then read the settings again.`,
		retry: "Read again",
		empty: "Set up this project",
		uninitialized: "This project uses the defaults. Choose stages, gates and skills with the operator to see them here.",
		setup: "Set up with operator",
		stageProgress: (reached, chosen) => `${reached} of ${chosen} done`,
		verifyCount: (count) => `${count} verify ${count === 1 ? "command" : "commands"}`,
		gateSummary: (verify, merge) => `${verify} · Merge approval: ${merge}`,
		skillCount: (count) => `${count} ${count === 1 ? "assignment" : "assignments"}`,
		pipelineCount: (count) => `${count} ${count === 1 ? "pipeline" : "pipelines"}`,
		noPipelines: "No pipelines configured.",
		purpose: "Purpose",
		skill: "Skill",
		createPipeline: "Create pipeline",
		backend: "Backend",
		localBackend: "Local",
		size: "Size",
		risk: "Risk",
		unset: "Undetermined",
		risks: {
			low: "Low",
			medium: "Medium",
			high: "High"
		},
		stages: "Stages",
		stage: (number, name) => `${number}. ${name}`,
		stageNames: {
			1: "North Star",
			2: "Sizing",
			3: "Factory decision",
			4: "Architecture",
			5: "Stack",
			6: "Principles, gates and rule packages"
		},
		noStages: "No stages selected.",
		reached: "Done",
		open: "Open",
		start: "Start stage",
		startStage: (stage) => `Start stage ${stage}`,
		stageUnavailable: (number) => `Stage ${number} is no longer open. Reopen Settings to see the current stages.`,
		gates: "Gates",
		noGates: "No gates configured.",
		merge: (pipeline) => `Merge approval · ${pipeline}`,
		mergeModes: {
			auto: "Automatic",
			human: "Manual"
		},
		noSkills: "No skills mapped.",
		starting: "Starting operator…",
		started: "Operator started.",
		launchFailed: "The operator could not start.",
		launchNext: `Check ${h.operatorSettings} and try again.`,
		typeYourself: (command) => `The agent starts this skill only from a single typed line, and this line is too long for that. Open an agent session in the project and type: ${command}`
	},
	start: {
		title: "Start",
		open: "Start",
		openHint: "Opens the start actions",
		close: "Close",
		cancel: "Cancel",
		go: {
			pipeline: "Start run",
			single: "Start session",
			talk: "Start session"
		},
		talkPrompts: {
			"ready-for-human": (id) => `${id}: What information do you need from me?`,
			"needs-info": (id) => `${id}: Which questions are open? Go through them with me.`,
			"needs-triage": (id) => `${id}: Help me decide what happens with it.`,
			raw: (id) => `${id} is still raw. Work it out with me.`
		},
		starting: "Starting …",
		modeLabel: "What to start",
		modes: {
			pipeline: "Pipeline",
			single: "Session"
		},
		directChange: {
			label: "Direct change",
			hint: "Start an operator session to make a direct change to the project."
		},
		stage: {
			label: "Stage",
			hint: "Open Settings to start an open project stage."
		},
		pipelineTitle: "Pipeline",
		pipelinesLoading: "Reading pipelines and agents …",
		pipelinesEmpty: "No pipeline is configured. Choose Session or add a pipeline on the Pipelines page.",
		pipelinesNext: "Check the pipeline files and reopen Start.",
		pipelinesFailed: "Pipelines not readable",
		coordinator: "Coordinator",
		stepsLabel: "Steps of the pipeline",
		setup: (model, effort) => `${model ?? "default model"} · ${effort ?? "default effort"}`,
		unusable: "This pipeline cannot be used. Check its configuration and reopen Start.",
		agentsFailed: "Agents not readable",
		stepOn: (step) => `Run step ${step}`,
		fixStep: (step) => `${step} · on findings`,
		noEffort: (agent) => `${agent} takes no effort; its model carries the level`,
		worktree: "Create worktree",
		checking: "Checking the preconditions …",
		checksFailed: "Preconditions cannot be checked",
		blocked: (ids) => `Open dependencies block this item: ${ids.join(", ")}. Finish them before starting the run.`,
		met: (n) => `${n} more met.`,
		notBuilt: (delivery) => `It is ${delivery}; a run without a build step starts only for a built entry.`,
		agentLabel: "Agent",
		modelLabel: "Model",
		effortLabel: "Effort",
		agentDefault: "agent's default",
		showOptions: (field) => `Show suggestions for ${field}`,
		templateLabel: "Prompt template",
		templateSetting: "Start session (setting)",
		templateStep: (step, pipeline) => `Step ${step} of pipeline ${pipeline}`,
		noTemplates: "No template readable. Write the prompt yourself.",
		templatesFailed: "Step templates not readable",
		settingsFailed: h.settingsFailed,
		promptLabel: "Prompt",
		lockPipelinesLoading: "Waiting for the pipelines …",
		lockPipelinesFailed: "Without readable pipelines no run starts.",
		lockChecking: "Waiting for the preconditions …",
		lockChecksFailed: "The preconditions cannot be checked.",
		lockMissing: (n) => n === 1 ? "One precondition is missing." : `${n} preconditions are missing.`,
		lockNoStep: "Tick at least one step.",
		lockStepEffort: (step) => `${step}: effort needs a model. Enter one or clear the effort.`,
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
		runnerAnswered: (code, cause) => `${h.runner} answered ${code}: ${cause}`,
		startedRun: (pipeline, id) => `Started a run with pipeline ${pipeline} over ${id}.`,
		startedSession: (agent, id) => `Started a session with ${agent} for ${id}, in a new tab.`,
		toRuns: "To the Runs",
		sessionsFailed: (reason) => `Single sessions not read, their badges may be missing. ${reason}`,
		dismiss: "Dismiss notice",
		requestFailed: `${h.failed} Reopen the dialog.`,
		paneEmpty: "No entry to start",
		paneEmptyWhy: "A start begins at an entry: choose Start on an entry in the List, and its start shows here.",
		toList: "To the List"
	},
	workStates: {
		loading: "Reading the work store …",
		emptyTitle: "No work in this project yet.",
		emptyText: "Epics, features and stories will appear here once the project has a work store. Setup creates it with you.",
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
		noItemsText: (workDir, contextFile) => `Work items are read from ${workDir}/, the work root named in ${contextFile}. They appear here as soon as the first one exists.`,
		openContext: (contextFile) => `Open ${contextFile}`,
		openingContext: (contextFile) => `Opening ${contextFile} …`
	},
	requestErrorTitle: "The list could not be loaded.",
	requestErrorNext: h.readLogAndReopen,
	workspaceErrorTitle: "It is unclear which project this editor shows.",
	noFocusedWorkspace: `${h.name} shows no workspace.`,
	noFocusedWorkspaceNext: h.openProject,
	ambiguousWorkspace: (count, name, branch) => `${h.name} lists ${count} workspaces named "${name}" on branch "${branch}", so the focused project is unclear.`,
	ambiguousWorkspaceNext: (marker) => `Write the project's absolute folder into ${marker} and open it again.`,
	unlistedWorkspace: h.unlisted,
	unlistedWorkspaceNext: h.unlistedNext,
	markerErrorTitle: "The marker file could not be read.",
	notInEditor: `This page runs only as ${h.name}'s editor for the marker file.`,
	markerErrorNext: (marker) => `Open ${marker} in ${h.name} again.`,
	kinds: {
		epic: "Epic",
		feature: "Feature",
		story: "Story",
		bug: "Bug",
		todo: "Todo",
		debt: "Debt"
	},
	requirements: {
		native: {
			emptyWhy: "Epics, features, stories and bugs appear here as soon as the work store has entries.",
			unreadableNext: "Fix the cause shown below and read the work store again.",
			noWorkspace: "The project has no space in the app.",
			unexpectedAction: (kind) => `The action returned "${kind}". Check the project settings.`,
			open: "Open",
			dueFormat: "YYYY-MM-DD",
			pending: "Sending …"
		},
		tabsLabel: "Entries",
		tabs: {
			tree: "Tree",
			todos: "Todos",
			debts: "Debts"
		},
		search: "Search  /",
		searchLabel: "Search the tree by title or ID, key /",
		chipsLabel: "Filters",
		chips: {
			next: "Next",
			waiting: "Waiting",
			bugs: "Bugs",
			review: "◎ Review open"
		},
		chipHint: "Filters the tree, a second click clears the filter",
		signal: {
			quiet: (count) => count === 1 ? "1 notice from the check or git" : `${count} notices from the check or git`,
			error: (count) => count === 1 ? "1 error from the check or git" : `${count} errors from the check or git`
		},
		create: "New",
		createHint: "Capture an idea, bug, debt or todo",
		noMatch: "No entry matches the search and filter.",
		empty: {
			tree: "No open entry in the tree. Capture one with \"New\".",
			todos: "No open todo. Add one with \"New\".",
			debts: "No debt. Capture one with \"New\"."
		},
		row: {
			treeLabel: "Requirements tree. Arrows move and fold, Home and End jump, Enter opens the file.",
			state: {
				todo: "open",
				doing: "in progress",
				done: "done",
				blocked: "waiting",
				raw: "not specified",
				wontfix: "dropped"
			},
			next: (state) => `next, ${state}`,
			progress: {
				criteria: (done, total) => `${done} of ${total} criteria ticked`,
				units: (done, total) => `${done} of ${total} delivered`
			},
			triage: {
				"needs-triage": "Triage",
				"needs-info": "Question open",
				"ready-for-human": "for you"
			},
			review: "◎ Review open",
			unmet: "Unmet",
			waitsFor: (slug) => `waits for ${slug}`,
			bug: "Bug",
			due: (date) => `due ${date}`,
			noDue: "no date",
			size: (size) => `size ${size}`,
			debtState: {
				open: "open",
				accepted: "accepted",
				paid: "paid",
				superseded: "superseded"
			},
			expand: "Expand",
			collapse: "Collapse",
			finished: (count) => `✓ ${count}`,
			showFinished: (count) => count === 1 ? "Show 1 finished entry" : `Show ${count} finished entries`,
			hideFinished: (count) => count === 1 ? "Hide 1 finished entry" : `Hide ${count} finished entries`,
			finishedEntries: (count) => count === 1 ? "✓ 1 finished entry" : `✓ ${count} finished entries`,
			openHint: `A click opens the file ${h.inEditor}`
		},
		check: {
			title: (errors, warnings) => `The check reports ${errors === 1 ? "1 error" : `${errors} errors`} and ${warnings === 1 ? "1 warning" : `${warnings} warnings`}`,
			hint: "A click on a message opens the file.",
			failed: "The check of the work store failed",
			severity: {
				error: "Error",
				warning: "Warning"
			},
			findings: findings$1
		},
		uncommitted: {
			title: (count, workDir) => count === 1 ? `1 uncommitted file under ${workDir}/` : `${count} uncommitted files under ${workDir}/`,
			hint: `${name} commits nothing. The button opens ${h.sourceControl}, or closes it if it is open.`,
			show: "Show Source Control",
			failed: "Uncommitted files not counted"
		},
		detailsFailed: "Findings and uncommitted files not read",
		failed: {
			open: (id) => `${id} not opened`,
			done: (id) => `${id} not marked done`,
			sourceControl: "Source Control not opened"
		},
		capture: {
			title: "Capture new",
			description: `Idea, bug and debt start an agent session in a new tab, with the prompt from the ${h.settingsName}.`,
			label: "One line",
			placeholder: "The idea, the error or the debt",
			kinds: {
				idea: "Idea",
				bug: "Bug",
				debt: "Debt"
			},
			todo: "Create todo …",
			cancel: "Cancel",
			failed: "Agent session not started"
		},
		settingFault: {
			promptEmpty: (setting) => `The setting ${setting} is empty. Fill it in with a prompt that holds {text} in ${h.settingsPlace}.`,
			promptWithoutText: (setting) => `The setting ${setting} holds no {text}, so what you typed would be lost. Add {text} in ${h.settingsPlace}.`,
			notText: (setting) => `The setting ${setting} is no text. Correct it in ${h.settingsPlace}.`,
			unknownAgent: (setting, value, known) => `The setting ${setting} is "${value}", expected one of ${known.join(", ")}. Correct it in ${h.settingsPlace}.`,
			effortWithoutModel: (effort, model) => `The setting ${effort} is set but ${model} is empty: an effort needs a model. Fill in ${model} or empty ${effort} in ${h.settingsPlace}.`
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
			failed: "Todo not created"
		},
		move: "Move",
		moveHint: "Gives the entry a new ID, also renames",
		moveForm: {
			title: "Move or rename",
			newId: "New ID",
			newIdHint: `The subtree moves along, and every blocked_by, pays and refs naming it follows. Mentions in running text stay as they are. ${name} commits nothing.`,
			cancel: "Cancel",
			submit: "Move",
			failed: "Not moved"
		},
		remove: "Delete",
		removeHint: "Deletes the entry with its subtree, asks first",
		removeForm: {
			title: "Delete?",
			goes: (count) => count === 1 ? "This entry goes" : `Goes with it: ${count} entries`,
			hint: `Deleting takes the subtree along and is refused while a blocked_by points at it. ${name} commits nothing.`,
			debtHint: "Deleting a debt is also refused while a pays or refs names it.",
			cancel: "Cancel",
			submit: "Delete",
			failed: "Not deleted"
		},
		requestFailed: `${h.failed} ${h.reopenMarker}`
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
		operatorHint: "Answers questions about the project and makes changes with you."
	},
	evolution: {
		title: "Evolution",
		coach: "Coach",
		hint: "Reviews past runs and proposes improvements.",
		loading: "Reading evolution settings …",
		setup: "Evolution is off. Set up with operator.",
		pending: (file) => `${file} awaits your answer. Reply in the coach’s terminal.`,
		starting: "Starting coach …",
		started: "Coach started.",
		failed: "Coach could not start.",
		next: "Check the project settings and runner, then try again.",
		off: "Off",
		"on-demand": "On demand",
		"after-run": "After each merged run",
		threshold: (n) => n === 1 ? "After 1 item" : `After ${n} items`,
		autonomy: (n) => `Autonomy level ${n}`,
		level: {
			2: "The coach proposes changes. You decide.",
			3: "The coach can adopt better agent, model or effort settings after measurement. You decide on other changes."
		}
	},
	companion: {
		title: "Companion",
		hint: "Watches a running session and flags problems for you.",
		intro: "A second agent reads the session's transcript and the project records after each turn and tells only you what does not fit. It costs about as much as the operator.",
		consent: "When you start it, you allow it to read both.",
		question: "Which session should the companion watch?",
		onlyHere: "Only sessions in this project are shown.",
		loading: "Reading the running sessions …",
		readFailed: "Running sessions not readable",
		readNext: "Read the sessions again.",
		readAgain: "Read again",
		emptyTitle: "No session running",
		emptyText: "No agent session is open in a terminal of this project. Start the operator to discuss your project. Its session then appears here, and you can add a companion.",
		startOperator: "Start operator",
		start: "Start companion",
		starting: "Starting companion …",
		startedBeside: (session) => `Companion started in a terminal beside “${session}”.`,
		startedInTab: (session) => `Companion started in a tab of its own, because ${h.name} could not open it beside “${session}”. It watches the session from there.`,
		launchFailed: "The companion could not start.",
		sessionEnded: "The session has ended, or no agent runs in it any more.",
		sessionEndedNext: "Choose a running session and try again.",
		requestFailed: h.failed,
		launchNext: `Check ${h.inRunner} whether a companion opened beside the session. If none did, try again.`
	},
	views: {
		label: "View",
		map: "Map",
		list: "List"
	},
	/**
	* What a mod gallery's entry shows when it was copied without the command line. The entry carries
	* its own copy of these texts, which a test compares with them.
	*/
	setupNote: {
		title: `${name} is not installed yet`,
		run: "In a terminal of this app, in your project's folder, run:",
		install: `npm install -g ${name}`,
		init: `oxo init`,
		open: `Then open "${name}" in the command palette.`
	},
	/** A host's own pane that shows the views natively, such as a mod of a desktop app. */
	pane: {
		starting: `Starting oxo ui for this project …`,
		connecting: `Connecting to oxo ui …`,
		connected: `Connected to oxo ui`,
		retry: "Try again",
		noProject: "This space's folder lies in no Git repository.",
		noProjectNext: "Open the pane in a space whose folder is a project, or change the space's folder.",
		remote: "This space runs on another machine; the pane serves projects on this computer only.",
		remoteNext: "Open the pane in a space on this computer.",
		notInstalled: `The pane does not know how to start oxo ui.`,
		notInstalledNext: `Run oxo init in a terminal of this app, then try again.`,
		startFailed: `oxo ui could not be started.`,
		startFailedNext: `Run oxo init in a terminal of this app again, then try again.`,
		ended: `oxo ui ended before it served the project.`,
		endedNext: "Fix the cause its last lines name, then try again.",
		silent: `oxo ui started but printed no address.`,
		silentNext: "End its terminal with the command below, then try again.",
		noAnswer: `oxo ui does not answer.`,
		noAnswerNext: "End its terminal with the command below, then try again.",
		failed: "The pane ran into an unexpected error.",
		failedNext: "Try again; the detail below names the cause.",
		pending: `This view is not drawn in this pane yet; a later version of ${name} brings it here.`,
		loadingView: "Loading this view …",
		viewFailed: "This view could not read its data.",
		viewFailedNext: "Try again; the detail above names the cause."
	},
	/** The host's names of the agents it starts, as the map shows them; a name it does not know stands as it is. */
	agentName,
	/** An agent whose kind the host does not name. */
	unknownAgent: "Agent",
	map: {
		reviewSign: "◎ Review open",
		reviewsOpen: (count) => count === 1 ? "◎ 1 review open" : `◎ ${count} reviews open`,
		reviewsHint: "Jumps to the next star with an open review",
		composeRunHint: "Composes a run of this feature's open stories",
		badge: {
			/** What works at a star where no run's task puts the agent. */
			session: "Session",
			live: (what, state) => state === null ? what : `${what} · ${state}`,
			agents: (count) => count === 1 ? "1 agent" : `${count} agents`,
			failed: (reason) => `Workers of runs not read: ${reason} The map asks again at the next change of an agent; if this stays, ${h.ifItStays}.`
		},
		focusFailed: (agent, reason) => `Location of "${agent}" unknown, its logo may sit wrong. ${reason}`,
		agents: {
			title: "Agents",
			count: (count) => `Agents ${count}`,
			hint: "Agents in this workspace without a work item on the map: expand or collapse",
			loading: "Loading agents …",
			empty: `No agent without a work item. Agents you start ${h.inRunner} appear here.`,
			untitled: "Untitled agent",
			noTerminal: `${h.runner} names no terminal, peek not possible`,
			failed: (reason) => `Agents not read: ${reason} ${h.agentsFailedNext}`
		},
		kinds: {
			project: "Project",
			epic: "Epic",
			feature: "Feature"
		},
		caption: (done, total, next) => `${done} of ${total} done · ${next} next`,
		reached: (total) => `All ${total} done · goal reached`,
		empty: "Nothing planned at this level yet. Its stories and features appear here.",
		back: "Back",
		backArrow: "← ",
		crumbs: "Levels",
		crumbSep: "›",
		cut: "…",
		field: (title) => `Map ${title}`,
		ring: (done, total) => `${done} of ${total}`,
		/** What a star tells besides its title, one part after another: id, delivery, blocked, ring, … */
		tip: (parts) => parts.join(" · "),
		deliveries: {
			open: "open",
			built: "built",
			verified: "verified",
			unmet: "unmet",
			accepted: "accepted"
		},
		starLabel: (title, tip) => `${title} · ${tip}`,
		errorTitle: "The map could not be drawn.",
		unknownBlocker: (item, blocker) => `${item} lists ${blocker} as a blocker, but that work item is missing from the work store.`,
		missingLevel: (level) => `The work store has no epic or feature named ${level}.`,
		invalidLevel: (level, type) => `${level} is a ${type}. A map level needs an epic or feature.`,
		errorNext: "Fix the work item the message names, then open this editor again.",
		horizontal: "Horizontal",
		motion: "Motion",
		reload: "Reload",
		reloading: "Reloading…",
		refreshInterval: "Refresh interval",
		refreshOff: "Off",
		refreshSeconds: (seconds) => `${seconds} s`,
		trackerEmpty: "The issue tracker has no work items. Add an issue and reload the map.",
		pulse: {
			button: "Pulse controls",
			eyebrow: "Pulse",
			title: "Rhythm of the lanes",
			fields: {
				length: {
					label: "Length",
					unit: "px"
				},
				speed: {
					label: "Speed",
					unit: "px/s"
				},
				gap: {
					label: "Gap",
					unit: "px"
				},
				core: {
					label: "Core",
					unit: "px"
				},
				glow: {
					label: "Glow",
					unit: "px"
				},
				opacity: {
					label: "Opacity",
					unit: ""
				}
			},
			range: (min, max) => `${min} to ${max}`,
			longerThanGap: "Length at most the gap",
			reset: "Reset",
			close: "Close"
		},
		keys: "Arrows: next star · Enter: open · Esc: close, one level up · Double-click the field: rest position",
		saveFailed: (reason) => `Setting not saved: ${reason}`,
		agentState: {
			working: "● working",
			waiting: "? waiting for you",
			blocked: "! blocked",
			done: "✓ done"
		},
		peek: {
			open: "Peek",
			openHint: "Shows the last lines of the terminal without switching tabs",
			title: (name) => `Peek: ${name}`,
			loading: "Loading the last lines …",
			empty: "The terminal has not printed anything yet.",
			denied: h.peekDenied,
			errorTitle: "Terminal not read",
			errorNext: `Close the peek and open it again, or switch to the terminal ${h.inTabs}.`,
			toTerminal: "To terminal",
			close: "Close",
			lines: "Last lines of the terminal, read-only"
		},
		node: {
			label: (title) => `Node ${title}`,
			states: {
				closed: "done",
				free: "free",
				blocked: "blocked"
			},
			progress: (done, total) => `${done} of ${total} criteria ticked`,
			waitsFor: (names) => names.length === 0 ? "held for you by its disposition" : `waits for ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`}`,
			frees: (titles) => `frees: ${titles.join(", ")}`,
			open: "Open",
			openHint: `Opens the file ${h.inEditor}`,
			openFailed: (id) => `${id} did not open.`,
			close: "Close",
			terminal: "Show terminal",
			terminalHint: `Brings the agent's terminal to the front ${h.inRunner}`,
			terminalFailed: `The terminal did not come to the front. Switch to it ${h.inTerminalTabs}.`,
			terminalNotFocused: `${h.runner} did not move to the terminal; another view took the focus. Try again.`
		},
		unknownAnswer: (method) => `plugin.request ${method}: the worker answered in a shape this editor does not know. ${h.unknownAnswerNext}`,
		requestFailed: `${h.failed} ${h.reopen}`
	}
});
function englishTexts(host) {
	return textsWith$1(phrasesOf$1(host));
}
// src/host/plugin-ui/texts/de.ts
/** The phrases for the host, in German. */
function phrasesOf(host) {
	return host.kind === "plugin" ? pluginPhrases(host.name, host.command) : serverPhrases(host.name);
}
function pluginPhrases(host, command) {
	return {
		name: host,
		runner: host,
		runnerLabel: host,
		inRunner: `in ${host}`,
		fromRunner: `von ${host}`,
		runState: `${host}s Stand des Laufs`,
		inTabs: `in ${host}s Tabs`,
		inTerminalTabs: `in ${host}s Terminal-Tabs`,
		starter: "dieses Plugin",
		inEditor: `in ${host}s Editor`,
		sourceControl: `${host}s Source Control`,
		failed: `Im Plugin ist ein Fehler aufgetreten; sein Log in ${host} nennt die Ursache.`,
		checkHost: `Prüfen, ob das Plugin ${name} in ${host} aktiv ist, dann diesen Editor erneut öffnen.`,
		readLogAndReopen: `Das Log des Plugins in ${host} ansehen, dann diesen Editor erneut öffnen.`,
		reopenMarker: `Öffne ${editorMarker} neu.`,
		reopen: "Diesen Editor erneut öffnen.",
		ifItStays: `das Log des Plugins in ${host} ansehen`,
		settingsPlace: `${host} unter Einstellungen › Plugins › ${name}`,
		settingsName: "Einstellungen des Plugins",
		settingsFailed: "Einstellungen des Plugins nicht nutzbar",
		operatorSettings: "Operator-Einstellungen des Plugins",
		logName: "Plugin-Log",
		openLog: "Plugin-Log öffnen",
		readingLog: "Plugin-Log wird gelesen …",
		emptyLog: "Das Plugin-Log enthält keine Einträge.",
		openProject: `Den Workspace des Projekts in ${host} öffnen, dann diesen Editor erneut.`,
		unlisted: (path) => `${host} listet keinen Workspace unter ${path}, dem Ordner aus der Markerdatei.`,
		unlistedNext: `Den Ordner in ${host} als Projekt hinzufügen oder die Markerdatei korrigieren.`,
		agentsFailedNext: `Nennt ${host} eine fehlende Freigabe, ${name} in ${host} unter Einstellungen › Plugins freigeben; die Liste fragt bei der nächsten Änderung eines Agenten erneut.`,
		peekDenied: `Einblick braucht die Freigabe, Terminals zu lesen. Gib ${name} in ${host} unter Einstellungen › Plugins frei, dann öffne den Einblick erneut.`,
		unknownAnswerNext: `„${command} plugin restart local.${name}“ ausführen, dann diesen Editor erneut öffnen.`
	};
}
function serverPhrases(host) {
	const reopen = "dann diese Ansicht erneut öffnen.";
	const checkServer = `Prüfen, ob oxo ui noch läuft, ${reopen}`;
	return {
		name: host,
		runner: "Der Runner",
		runnerLabel: "Runner",
		inRunner: "im Runner",
		fromRunner: "vom Runner",
		runState: "Der Stand des Laufs beim Runner",
		inTabs: "in den Tabs des Runners",
		inTerminalTabs: "in den Terminal-Tabs des Runners",
		starter: name,
		inEditor: "in einem Editor",
		sourceControl: "die Source Control",
		failed: `Die Anfrage an den Server von ${name} ist fehlgeschlagen.`,
		checkHost: checkServer,
		readLogAndReopen: checkServer,
		reopenMarker: checkServer,
		reopen: checkServer,
		ifItStays: `prüfen, ob oxo ui noch läuft`,
		settingsPlace: `settings.json im Ordner ${name} deiner Benutzerkonfiguration`,
		settingsName: "Benutzereinstellungen",
		settingsFailed: "Benutzereinstellungen nicht nutzbar",
		operatorSettings: "Operator-Einstellungen des Benutzers",
		logName: "Server-Log",
		openLog: "Server-Log öffnen",
		readingLog: "Server-Log wird gelesen …",
		emptyLog: "Das Server-Log enthält keine Einträge.",
		openProject: `Das Projekt in ${host} öffnen, ${reopen}`,
		unlisted: (path) => `${host} listet keinen Workspace unter ${path}.`,
		unlistedNext: `Den Ordner in ${host} öffnen, ${reopen}`,
		agentsFailedNext: "Die Liste fragt bei der nächsten Änderung eines Agenten erneut.",
		peekDenied: "Der Runner erlaubt nicht, dieses Terminal zu lesen.",
		unknownAnswerNext: `oxo ui neu starten, ${reopen}`
	};
}
const textsWith = (h) => ({
	pipelines: {
		tab: "Pipelines",
		title: "Pipelines",
		loading: "Pipelines, Schritte und Agenten werden gelesen …",
		errorTitle: "Pipelines nicht lesbar",
		pipelineLabel: "Pipeline wählen",
		pipelineFile: (file) => `Pipeline-Datei ${file}`,
		unusable: "Diese Pipeline ist nicht nutzbar, darum lässt sich nicht bearbeiten, wer ihre Schritte ausführt.",
		coordinator: "Koordinator",
		fixStep: (step) => `${step} · bei Befunden`,
		stepFile: (file) => `Step-Datei ${file}`,
		sharedWith: (pipelines) => `auch in Pipeline ${pipelines.join(", ")}; eine Änderung wirkt dort mit`,
		agentLabel: "Agent",
		modelLabel: "Modell",
		effortLabel: "Effort",
		runnerDefault: (agent) => `Vorgabe (${agent})`,
		agentDefault: "Vorgabe des Agenten",
		notInstalled: (agent) => `${agent} (nicht installiert)`,
		noEffort: (agent) => `${agent} kennt keinen Effort; sein Modell trägt die Stufe`,
		agentsFailed: "Installierte Agenten unbekannt",
		effortWithoutModel: (name) => `${name}: Ein Effort braucht ein Modell. Wähl ein Modell oder leere den Effort.`,
		save: "Speichern",
		saving: "Speichert …",
		reset: "Änderungen verwerfen",
		saved: (files) => `Gespeichert in ${files.join(", ")}.`,
		saveFailed: "Nicht gespeichert",
		emptyWhy: "Eine Pipeline nennt die Schritte eines Laufs und wer sie bearbeitet. Der Operator legt eine an; sie erscheint dann hier."
	},
	runs: {
		tab: "Läufe",
		title: "Läufe",
		loading: "Läufe werden gelesen …",
		loadingStatus: "Laufstatus wird gelesen …",
		loadingTasks: "Tasks werden gelesen …",
		emptyTitle: "Noch kein Lauf in diesem Projekt.",
		emptyHint: "Läufe, die du in diesem Editor startest, erscheinen hier, die neuesten zehn.",
		errorTitle: "Läufe nicht lesbar",
		errorNext: "Behebe die Ursache, dann lies erneut.",
		readAgain: "Erneut lesen",
		requestFailed: `${h.failed} ${h.checkHost}`,
		runningTitle: "In Arbeit",
		noneRunning: "Kein Lauf läuft.",
		finishedTitle: "Abgeschlossen",
		noneFinished: "Noch kein Lauf ist beendet.",
		allRuns: "Alle Läufe",
		closeRun: "Lauf schließen",
		tasksDone: (done, total) => `${done} von ${total} fertig`,
		started: (start) => `Gestartet ${start}`,
		dateTime: (at) => `${at.day}.${at.month}.${at.year} ${at.time}`,
		state: {
			running: "läuft",
			finished: "fertig",
			stopped: "angehalten",
			unknown: "unbekannt",
			unreadable: `${h.runnerLabel} nicht lesbar`
		},
		merged: "gemergt",
		runUnder: (ancestor, count) => `${ancestor} · ${count} ${count === 1 ? "Work Item" : "Work Items"}`,
		runMixed: (first, more) => `${first} + ${more} weitere`,
		pointsTitle: "Punkte der Worker",
		actionsTitle: "Hook-Aktionen",
		loadingActions: "Hook-Aktionen werden geladen…",
		noActions: "Für diesen Lauf hat kein Hook eine Aktion gestartet.",
		actionsError: "Hook-Aktionen konnten nicht gelesen werden. Prüfe die gespeicherten Aktionen.",
		actionStatus: {
			running: "Läuft",
			succeeded: "Erfolgreich",
			failed: "Fehlgeschlagen",
			aborted: "Abgebrochen",
			wait_exceeded: "Wartezeit überschritten"
		},
		actionExit: (code) => code === null ? "Exit-Code unbekannt" : `Exit-Code ${code}`,
		abortedAgentHook: "Der Agent-Hook endete ohne Ergebnis. Prüfe die Ausgabe der Sitzung.",
		abortedAction: "Ergebnis unbekannt. Prüfe, ob die Sandbox den Prozess gestoppt hat.",
		pointsHint: "Du kannst aus einem Punkt von Hand eine Aufgabe machen.",
		loadingPoints: "Punkte der Worker werden geladen…",
		noPoints: "Für diesen Lauf hat noch kein Worker eine Entscheidung oder Aufgabe festgehalten.",
		pointsError: "Punkte der Worker konnten nicht gelesen werden. Prüfe die Ursache und öffne Läufe erneut.",
		choice: "Entscheidung zum Bestätigen",
		action: "Aufgabe für dich",
		pointReason: (reason) => `Grund: ${reason}`,
		tasksTitle: "Tasks",
		noTasks: "Der Lauf hat keine Task.",
		tasksOrder: `Work Item · Step, in der geplanten Reihenfolge; Stand ${h.fromRunner}.`,
		task: {
			waiting: "wartet",
			running: "läuft",
			done: "fertig",
			failed: "gescheitert"
		},
		tasksLabel: "Tasks",
		doneOf: (done, total) => `${done} von ${total}`,
		tasksHint: "fertig",
		pipelineLabel: "Pipeline",
		coordinatorHint: "ihr Koordinator steuert den Lauf",
		placeLabel: "Arbeitet in",
		inWorktree: "eigenem Worktree",
		inCheckout: "dem Checkout",
		runLabel: "Lauf",
		runHint: h.inRunner,
		showTerminal: "Terminal zeigen",
		terminalHint: "Holt den Tab des Koordinators nach vorn. Dort wird der Lauf gesteuert.",
		terminalNotFocused: `${h.runner} wechselte nicht zum Terminal; eine andere Ansicht nahm den Fokus. Erneut versuchen.`,
		merge: "Mergen",
		merging: "Wird gemergt …",
		mergeHint: "Mergt den Branch des Laufs in den Branch, von dem er startete",
		closeToMerge: "Alle Tasks sind fertig. Das Terminal des Koordinators schließen, dann mergen.",
		mergeDone: (branch, base) => `${branch} in ${base} gemergt.`,
		conflict: (branch, base) => `${branch} steht im Konflikt mit ${base}`,
		conflictNext: (base) => `Nichts geändert. Von Hand in ${base} mergen und diese Dateien auflösen.`,
		runUnknown: (run) => `${h.runner} kennt den Lauf ${run} nicht mehr, etwa nach einem Neustart; der Stand seiner Tasks ist weg.`,
		runUnreadable: (cause) => `${h.runState} ist nicht lesbar: ${cause} Die Seite fragt in 5 s erneut.`,
		titlesUnreadable: (cause) => `Titel nicht gelesen: ${cause}`,
		actionFailed: (action) => `${action} fehlgeschlagen`
	},
	nativeRuns: {
		unreadable: "Status nicht lesbar",
		unknown: (run) => `Der Runner kennt den Lauf ${run} nicht mehr. Der Zustand seiner Aufgaben fehlt.`,
		statusFailed: (cause) => `Der Laufstatus ist nicht lesbar: ${cause} Die Ansicht versucht es in 5 s erneut.`,
		tasksOrder: "Arbeitspunkt · Schritt, in der Reihenfolge des Laufplans.",
		runHint: "Runner-ID",
		terminalNotFocused: "Das Terminal der Koordination ist nicht im Vordergrund. Versuche es erneut.",
		runnerAnswered: (code, cause) => `Der Runner meldet ${code}: ${cause}`,
		earlier: (title) => `${title} nach vorn verschieben`,
		later: (title) => `${title} nach hinten verschieben`,
		on: (label) => `${label}: an`,
		off: (label) => `${label}: aus`
	},
	compose: {
		open: "Lauf zusammenstellen",
		title: "Lauf zusammenstellen",
		loading: "Work Items werden gelesen …",
		offerLabel: "Angebot",
		search: "Suche  /",
		searchLabel: "Angebot nach Titel oder ID durchsuchen",
		tasks: "Stories und Bugs",
		debts: "Schulden",
		todos: "Todos",
		someChosen: (n, of) => `${n} von ${of}`,
		blocked: "blockiert",
		bug: "Bug",
		due: (day) => `fällig ${day}`,
		noOffers: "Nichts zu starten: Im Work Store ist keine Story, kein Bug, Todo oder keine Schuld offen.",
		noHits: (query) => `Kein Work Item passt zu „${query}“.`,
		clearSearch: "Suche leeren",
		picksTitle: "Auswahl",
		picksOrder: "Reihenfolge der Arbeit",
		reorderHint: "Am Griff ziehen oder Pfeiltasten nutzen",
		noPicks: "Noch kein Work Item gewählt.",
		noPicksTitle: "Work Items erscheinen hier in der Reihenfolge, in der der Lauf sie bearbeitet.",
		noPicksHint: "Im Angebot anhaken; jedes neue kommt ans Ende.",
		grip: (title) => `${title} verschieben`,
		remove: (title) => `${title} entfernen`,
		dropped: (count) => count === 1 ? "1 Work Item des letzten Starts ist nicht mehr wählbar" : `${count} Work Items des letzten Starts sind nicht mehr wählbar`,
		beyondCap: "über der Grenze",
		without: (steps) => `ohne ${steps.join(", ")}`,
		stepsPerItem: "Steps je Work Item:",
		stepAll: (step) => `${step}: alle`,
		stepSome: (step, n, of) => `${step}: ${n} von ${of}`,
		stepAllLabel: (step, all) => all ? `Step ${step} für alle Work Items ausschalten` : `Step ${step} für alle Work Items einschalten`,
		chipLabel: (step, title) => `Step ${step} für ${title}`,
		pipelineTitle: "Pipeline",
		pipelineLabel: "Pipeline wählen",
		steps: (steps) => `Steps: ${steps.join(", ")}`,
		worktree: "Worktree anlegen",
		worktreeHint: "Der Lauf arbeitet in einem neuen Worktree auf eigenem Branch; ohne ihn in diesem Checkout auf dem aktuellen Branch.",
		parallel: "Parallel",
		parallelHint: "Work Items, die nicht aufeinander warten, bekommen je einen Lauf mit eigenem Worktree und Branch und werden einzeln gemergt. Läufe, die dieselben Dateien ändern, können beim Merge kollidieren.",
		paramsTitle: "Parameter",
		change: "Ändern",
		collapse: "Einklappen",
		noTags: "Keine Grenze, jeder Schritt mit eigenem Modell und Effort",
		setupsTitle: "Modell und Effort je Schritt",
		setupsHint: "Sie gelten nur für diesen Lauf; dauerhaft ändert sie die Seite Pipelines.",
		tagSetup: (step, model, effort) => `${step}: ${[model, effort].filter((part) => part !== "").join(" · ") || "Standard des Agenten"}`,
		setupEffort: (step) => `${step}: Effort braucht ein Modell. Trag eins ein oder leer den Effort.`,
		max: "Höchstens Work Items",
		tagMax: (max) => `höchstens ${max}`,
		numberInvalid: "„Höchstens Work Items“ nimmt eine ganze Zahl ab 1.",
		counts: (items, steps) => [items === 1 ? "1 Work Item" : `${items} Work Items`, ...steps.map(([step, n]) => `${step} ${n}`)].join(" · "),
		previewTitle: "Das startet",
		runCount: (count) => count === 1 ? "1 Lauf" : `${count} Läufe nebeneinander`,
		inCheckout: (branch) => `Dieser Checkout · ${branch}`,
		runItems: (run) => `Work Items von ${run}, der Reihe nach`,
		unreviewed: (titles) => `Ohne Review: ${titles.join(", ")}`,
		checkAgain: "Erneut prüfen",
		preTitle: "Voraussetzungen",
		preOk: "erfüllt",
		preMissing: "fehlt",
		checking: "Voraussetzungen werden geprüft …",
		preMet: (count) => count === 1 ? "1 erfüllt" : `alle ${count} erfüllt`,
		preMoreMet: (count) => `${count} weitere erfüllt`,
		preShow: "Zeigen",
		preHide: "Ausblenden",
		pipelineValid: (pipeline) => `Pipeline ${pipeline} ist gültig`,
		pipelineBroken: (pipeline) => `Pipeline ${pipeline}`,
		canRun: (id) => `${id} kann laufen`,
		cannotRun: (id) => `${id} kann hier nicht laufen`,
		obstacle: {
			closed: "Keine offene Story, kein Bug, Todo und keine Schuld hat diese ID.",
			delivery: (delivery) => `Stand ${delivery}; ein Lauf startet nur für eine offene Story oder einen offenen Bug.`,
			blocked: (by) => `Blockiert von ${by.join(", ")}. Die Blocker davor einreihen.`,
			disposition: (disposition) => `Markiert als ${disposition}; ein Lauf startet erst, wenn sie bereit ist.`,
			outside: "Nicht in der Frontier."
		},
		obstacleNext: {
			closed: "Nimm es aus der Auswahl.",
			delivery: "Nimm es aus der Auswahl.",
			blocked: "",
			disposition: "Ändere die Markierung oder nimm es aus der Auswahl.",
			outside: "Nimm es aus der Auswahl."
		},
		finding: {
			"unknown-step": (step) => `nennt den Step "${step}", zu dem keine Step-Datei existiert. Lege die Datei an oder nenne einen vorhandenen Step.`,
			"wrong-kind": (step, kind, place) => place === "fix" ? `nennt "${step}" als fix-Step, doch der Step hat die Art ${kind}. Nenne einen Step der Art fix.` : `listet "${step}" unter steps, doch der Step hat die Art fix, die nur fix nimmt. Nenne ihn unter fix, oder liste einen build- oder verify-Step.`,
			"unknown-dep": (step, dep) => `Step "${step}" wartet auf "${dep}", das kein Step der Pipeline ist. Korrigiere die ID oder entferne sie aus deps.`,
			"duplicate-step": (step) => `Die Step-ID "${step}" kommt mehrfach vor. Gib jedem Step eine eigene ID.`,
			"round-step-id": (step) => `Step "${step}" hat eine ID wie eine Task einer Fix-Runde, fix oder mit -<Zahl> am Ende, deshalb würde run advance die Runden falsch zählen. Benenne den Step um.`,
			"dep-cycle": (steps) => `Die Steps ${steps.join(", ")} warten im Kreis aufeinander. Entferne eine ihrer deps.`,
			"missing-pipeline": () => "Das Projekt hat keine Pipeline-Datei. Führe init aus, das sie und ihre fehlenden Steps anlegt."
		},
		missing: (count) => `Start gesperrt: ${count === 1 ? "1 Voraussetzung fehlt" : `${count} Voraussetzungen fehlen`}.`,
		checkFailed: "Start gesperrt: Die Voraussetzungen sind nicht lesbar.",
		cancel: "Abbrechen",
		start: "Lauf starten",
		startMany: "Läufe starten",
		starting: "Startet …",
		errorTitle: "Start fehlgeschlagen",
		runnerAnswered: (code, cause) => `${h.runner} meldet ${code}: ${cause}`,
		offerErrorTitle: "Angebot nicht lesbar",
		read: {
			open: (title) => `${title} lesen`,
			region: (title) => `${title}, nur lesend`,
			back: "Zurück",
			close: "Leser schließen",
			editor: "Im Editor öffnen",
			loading: "Datei wird gelesen …",
			errorTitle: "Datei nicht lesbar",
			errorHint: "Der Text des Work Items ließ sich nicht lesen. Die Datei prüfen und erneut lesen; die Meldung steht unten.",
			retry: "Erneut lesen",
			emptyTitle: "Noch kein Text",
			emptyHint: "Das Work Item hat keinen Text unter seinem Titel. Im Editor schreiben.",
			editorTitle: "Nicht im Editor geöffnet",
			taskOpen: "offen",
			taskDone: "erledigt"
		}
	},
	memory: {
		loadFailed: (cause) => `${cause} Der Editor öffnete wie beim ersten Start; deine nächste Änderung ersetzt den Eintrag.`,
		saveFailed: (cause) => `Der Zustand des Editors wurde nicht gespeichert: ${cause}`
	},
	skillFiles: {
		installed: "installiert",
		missing: "nicht installiert",
		installedHead: `Von ${name} installiert`,
		missingNote: "Der Operator fragt vor der Installation mitgelieferter Skills.",
		installTitle: `${name}s Skills installieren?`,
		installNote: `${name} legt diese Dateien vor dem Start an.`,
		updateTitle: `${name}s Skills aktualisieren?`,
		updateNote: `Diese Version von ${name} bringt geänderte Skills mit.`,
		removeTitle: `${name}s Skills entfernen?`,
		removeNote: "Diese Dateien werden entfernt. Deine eigenen Dateien bleiben.",
		conflictTitle: "Eine eigene Datei ist im Weg",
		conflictNote: "Benenne oder verschiebe diesen Pfad und versuche es erneut.",
		added: "neu",
		changed: "geändert",
		deleted: "gelöscht",
		edited: "Du hast diese Datei geändert. Sie bleibt erhalten, wenn du sie nicht auswählst.",
		overwrite: "Meine Änderungen überschreiben",
		deleteEdited: "Meine geänderte Datei entfernen",
		installStart: "Installieren und starten",
		updateStart: "Aktualisieren und starten",
		skipUpdate: "Ohne Aktualisierung starten",
		remove: "Skills entfernen",
		removeConfirm: "Entfernen",
		removed: "Skills entfernt.",
		cancel: "Abbrechen",
		close: "Schließen",
		worktree: "Neuer Worktree",
		loadFailed: "Skill-Dateien konnten nicht gelesen werden. Prüfe das Projekt und versuche es erneut."
	},
	appearance: {
		title: "Darstellung",
		theme: "Farbschema",
		language: "Sprache",
		system: "System",
		light: "Hell",
		dark: "Dunkel",
		browser: "Browser",
		de: "Deutsch",
		en: "Englisch",
		saving: "Speichert…",
		failed: (cause) => `Darstellung konnte nicht gespeichert werden. ${cause} Prüfe den Server und versuche es erneut.`,
		linkInvalid: "Dieser Link ist unvollständig oder nicht mehr gültig.",
		openFailed: (cause) => `Ansichten konnten nicht geöffnet werden. ${cause} Öffne den aktuellen Link aus oxo ui.`
	},
	agentPreferences: {
		title: "Agenten",
		scope: "Alle Projekte",
		operator: "Operator",
		companion: "Companion",
		coach: "Coach",
		agent: "Agent",
		model: "Modell",
		effort: "Effort",
		defaultAgent: "Standard für Einzelsitzungen",
		watched: "Agent der beobachteten Sitzung",
		inherited: "Standard des Agenten",
		lock: "Wähle für den Companion einen Agenten, um Modell und Effort festzulegen. Sonst übernimmt er den Agenten der beobachteten Sitzung ohne Vorgaben.",
		help: "Diese Einstellungen gelten für alle Projekte. Leere Felder für Modell und Effort übernehmen die Einzelsitzungswerte des Agenten. Effort braucht ein Modell.",
		place: (file) => `Weitere Einstellungen: ${file ?? h.settingsPlace}.`,
		save: "Speichern",
		saving: "Speichert …",
		saved: "Gespeichert",
		cancel: "Abbrechen",
		retry: "Neu laden",
		error: (cause) => `Agenteneinstellungen: ${cause} Prüfe die Werte und den Zugriff auf die Einstellungen und versuche es erneut.`
	},
	settings: {
		tab: "Einstellungen",
		loading: "Projekteinstellungen werden gelesen …",
		error: "Projekteinstellungen nicht lesbar",
		errorNext: `Korrigiere die Datei oder prüfe das ${h.logName}. Lies die Einstellungen anschließend erneut.`,
		retry: "Erneut lesen",
		empty: "Projekt einrichten",
		uninitialized: "Dieses Projekt verwendet die Standardwerte. Wähle mit dem Operator Stufen, Gates und Skills, um sie hier zu sehen.",
		setup: "Mit Operator einrichten",
		stageProgress: (reached, chosen) => `${reached} von ${chosen} erledigt`,
		verifyCount: (count) => `${count} ${count === 1 ? "Prüfbefehl" : "Prüfbefehle"}`,
		gateSummary: (verify, merge) => `${verify} · Merge-Freigabe: ${merge}`,
		skillCount: (count) => `${count} ${count === 1 ? "Zuordnung" : "Zuordnungen"}`,
		pipelineCount: (count) => `${count} ${count === 1 ? "Pipeline" : "Pipelines"}`,
		noPipelines: "Keine Pipelines festgelegt.",
		purpose: "Zweck",
		skill: "Skill",
		createPipeline: "Pipeline anlegen",
		backend: "Backend",
		localBackend: "Lokal",
		size: "Größe",
		risk: "Risiko",
		unset: "Unbestimmt",
		risks: {
			low: "Niedrig",
			medium: "Mittel",
			high: "Hoch"
		},
		stages: "Stufen",
		stage: (number, name) => `${number}. ${name}`,
		stageNames: {
			1: "North Star",
			2: "Größe",
			3: "Factory-Entscheidung",
			4: "Architektur",
			5: "Stack",
			6: "Prinzipien, Gates und Regelpakete"
		},
		noStages: "Keine Stufen gewählt.",
		reached: "Erledigt",
		open: "Offen",
		start: "Stufe starten",
		startStage: (stage) => `Stufe ${stage} starten`,
		stageUnavailable: (number) => `Stufe ${number} ist nicht mehr offen. Öffne die Einstellungen erneut, um die aktuellen Stufen zu sehen.`,
		gates: "Gates",
		noGates: "Keine Gates festgelegt.",
		merge: (pipeline) => `Merge-Freigabe · ${pipeline}`,
		mergeModes: {
			auto: "Automatisch",
			human: "Von Hand"
		},
		noSkills: "Keine Skills zugeordnet.",
		starting: "Operator wird gestartet …",
		started: "Operator gestartet.",
		launchFailed: "Der Operator ließ sich nicht starten.",
		launchNext: `Die ${h.operatorSettings} prüfen und erneut versuchen.`,
		typeYourself: (command) => `Der Agent startet diesen Skill nur aus einer einzelnen getippten Zeile, und diese Zeile ist dafür zu lang. Öffne eine Agent-Session im Projekt und tippe: ${command}`
	},
	start: {
		title: "Starten",
		open: "Starten",
		openHint: "Öffnet die Startaktionen",
		close: "Schließen",
		cancel: "Abbrechen",
		go: {
			pipeline: "Lauf starten",
			single: "Session starten",
			talk: "Session starten"
		},
		talkPrompts: {
			"ready-for-human": (id) => `${id}: Was brauchst du für Infos von mir?`,
			"needs-info": (id) => `${id}: Welche Fragen sind offen? Geh sie mit mir durch.`,
			"needs-triage": (id) => `${id}: Hilf mir zu entscheiden, was damit passiert.`,
			raw: (id) => `${id} ist noch roh. Formulier es mit mir aus.`
		},
		starting: "Startet …",
		modeLabel: "Was starten",
		modes: {
			pipeline: "Pipeline",
			single: "Session"
		},
		directChange: {
			label: "Direkte Änderung",
			hint: "Starte eine Operator-Session für eine direkte Änderung am Projekt."
		},
		stage: {
			label: "Stufe",
			hint: "Öffne die Einstellungen, um eine offene Projektstufe zu starten."
		},
		pipelineTitle: "Pipeline",
		pipelinesLoading: "Pipelines und Agenten werden gelesen …",
		pipelinesEmpty: "Keine Pipeline konfiguriert. Wähle Session oder lege auf der Seite Pipelines eine Pipeline an.",
		pipelinesNext: "Prüfe die Pipeline-Dateien und öffne den Startdialog erneut.",
		pipelinesFailed: "Pipelines nicht lesbar",
		coordinator: "Koordinator",
		stepsLabel: "Schritte der Pipeline",
		setup: (model, effort) => `${model ?? "Standardmodell"} · ${effort ?? "Standard-Effort"}`,
		unusable: "Diese Pipeline ist nicht nutzbar. Prüfe ihre Konfiguration und öffne den Startdialog erneut.",
		agentsFailed: "Agenten nicht lesbar",
		stepOn: (step) => `Schritt ${step} ausführen`,
		fixStep: (step) => `${step} · bei Befunden`,
		noEffort: (agent) => `${agent} nimmt keinen Effort; sein Modell trägt die Stufe`,
		worktree: "Worktree anlegen",
		checking: "Vorbedingungen werden geprüft …",
		checksFailed: "Vorbedingungen nicht prüfbar",
		blocked: (ids) => `Offene Abhängigkeiten blockieren diesen Eintrag: ${ids.join(", ")}. Schließe sie ab, bevor du den Lauf startest.`,
		met: (n) => `${n} weitere erfüllt.`,
		notBuilt: (delivery) => `Der Eintrag ist ${delivery}; ein Lauf ohne Build-Schritt startet nur für einen gebauten.`,
		agentLabel: "Agent",
		modelLabel: "Modell",
		effortLabel: "Effort",
		agentDefault: "Standard des Agenten",
		showOptions: (field) => `Vorschläge für ${field} zeigen`,
		templateLabel: "Prompt-Vorlage",
		templateSetting: "Session starten (Einstellung)",
		templateStep: (step, pipeline) => `Schritt ${step} der Pipeline ${pipeline}`,
		noTemplates: "Keine Vorlage lesbar. Schreib den Prompt selbst.",
		templatesFailed: "Vorlagen der Schritte nicht lesbar",
		settingsFailed: h.settingsFailed,
		promptLabel: "Prompt",
		lockPipelinesLoading: "Wartet auf die Pipelines …",
		lockPipelinesFailed: "Ohne lesbare Pipelines startet kein Lauf.",
		lockChecking: "Wartet auf die Vorbedingungen …",
		lockChecksFailed: "Die Vorbedingungen sind nicht prüfbar.",
		lockMissing: (n) => n === 1 ? "Eine Vorbedingung fehlt." : `${n} Vorbedingungen fehlen.`,
		lockNoStep: "Hak mindestens einen Schritt an.",
		lockStepEffort: (step) => `${step}: Effort braucht ein Modell. Trag eins ein oder leer den Effort.`,
		lockAgentsLoading: "Wartet auf die Agenten …",
		lockAgentsFailed: "Ohne lesbare Agenten startet keine Session.",
		lockNoAgent: "Kein Agent installiert.",
		lockTalkLoading: "Wartet auf die Einstellungen …",
		lockSettingsLoading: "Wartet auf die Vorlagen …",
		lockEffort: "Effort braucht ein Modell: trag eins ein oder leer den Effort.",
		lockPrompt: "Der Prompt ist leer.",
		noAgent: `${h.runner} listet keinen Agenten, den ${h.starter} startet. Installier einen und öffne den Dialog neu.`,
		retryStart: "Behebe die Ursache und versuche den Start hier erneut.",
		errorTitle: "Nicht gestartet",
		runnerAnswered: (code, cause) => `${h.runner} antwortete ${code}: ${cause}`,
		startedRun: (pipeline, id) => `Lauf mit der Pipeline ${pipeline} über ${id} gestartet.`,
		startedSession: (agent, id) => `Session mit ${agent} für ${id} gestartet, in einem neuen Tab.`,
		toRuns: "Zu den Läufen",
		sessionsFailed: (reason) => `Einzelne Sessions nicht gelesen, ihre Badges fehlen womöglich. ${reason}`,
		dismiss: "Hinweis schließen",
		requestFailed: `${h.failed} Öffne den Dialog neu.`,
		paneEmpty: "Kein Eintrag zum Starten",
		paneEmptyWhy: "Ein Start beginnt bei einem Eintrag: wähle Start an einem Eintrag in der Liste, dann erscheint sein Start hier.",
		toList: "Zur Liste"
	},
	workStates: {
		loading: "Arbeit wird gelesen …",
		emptyTitle: "Noch keine Arbeit in diesem Projekt.",
		emptyText: "Epics, Features und Stories erscheinen hier, sobald das Projekt einen Work Store hat. Einrichten legt ihn mit dir an.",
		setup: "Einrichten",
		errorTitle: "Work Store nicht lesbar",
		errorText: `${name} konnte die Arbeit dieses Projekts nicht lesen. Die genannte Datei korrigieren oder ins ${h.logName} schauen, dann erneut lesen.`,
		retry: "Erneut lesen",
		readingAgain: "Wird erneut gelesen …",
		log: h.openLog,
		openingLog: h.readingLog,
		emptyLog: h.emptyLog,
		actionFailed: "Die Aktion ist fehlgeschlagen. Versuche es erneut.",
		noItemsTitle: "Noch keine Work Items.",
		noItemsText: (workDir, contextFile) => `Work Items kommen aus ${workDir}/, dem Work Root aus ${contextFile}. Sie erscheinen hier, sobald das erste da ist.`,
		openContext: (contextFile) => `${contextFile} öffnen`,
		openingContext: (contextFile) => `${contextFile} wird geöffnet …`
	},
	requestErrorTitle: "Die Liste ließ sich nicht laden.",
	requestErrorNext: h.readLogAndReopen,
	workspaceErrorTitle: "Unklar, welches Projekt dieser Editor zeigt.",
	noFocusedWorkspace: `${h.name} zeigt keinen Workspace.`,
	noFocusedWorkspaceNext: h.openProject,
	ambiguousWorkspace: (count, name, branch) => `${h.name} listet ${count} Workspaces namens „${name}“ auf Branch „${branch}“, daher ist das fokussierte Projekt unklar.`,
	ambiguousWorkspaceNext: (marker) => `Den absoluten Ordner des Projekts in ${marker} schreiben und die Datei erneut öffnen.`,
	unlistedWorkspace: h.unlisted,
	unlistedWorkspaceNext: h.unlistedNext,
	markerErrorTitle: "Die Markerdatei ließ sich nicht lesen.",
	notInEditor: `Diese Seite läuft nur als ${h.name}-Editor der Markerdatei.`,
	markerErrorNext: (marker) => `${marker} in ${h.name} erneut öffnen.`,
	kinds: {
		epic: "Epic",
		feature: "Feature",
		story: "Story",
		bug: "Bug",
		todo: "Todo",
		debt: "Schuld"
	},
	requirements: {
		native: {
			emptyWhy: "Epics, Features, Stories und Bugs erscheinen hier, sobald Einträge im Work Store liegen.",
			unreadableNext: "Behebe die angezeigte Ursache und lies den Work Store erneut.",
			noWorkspace: "Das Projekt hat keinen Space in der App.",
			unexpectedAction: (kind) => `Die Aktion meldet „${kind}“. Prüfe die Projekteinstellungen.`,
			open: "Öffnen",
			dueFormat: "JJJJ-MM-TT",
			pending: "Wird gesendet …"
		},
		tabsLabel: "Einträge",
		tabs: {
			tree: "Baum",
			todos: "Todos",
			debts: "Schulden"
		},
		search: "Suchen  /",
		searchLabel: "Baum nach Titel oder ID durchsuchen, Taste /",
		chipsLabel: "Filter",
		chips: {
			next: "Als Nächstes",
			waiting: "Wartet",
			bugs: "Bugs",
			review: "◎ Review offen"
		},
		chipHint: "Filtert den Baum, ein zweiter Klick hebt den Filter auf",
		signal: {
			quiet: (count) => count === 1 ? "1 Hinweis von Prüfung oder git" : `${count} Hinweise von Prüfung oder git`,
			error: (count) => count === 1 ? "1 Fehler von Prüfung oder git" : `${count} Fehler von Prüfung oder git`
		},
		create: "Neu",
		createHint: "Idee, Bug, Schuld oder Todo erfassen",
		noMatch: "Kein Eintrag passt zu Suche und Filter.",
		empty: {
			tree: "Kein offener Eintrag im Baum. Erfasse einen mit „Neu“.",
			todos: "Kein offenes Todo. Lege eines mit „Neu“ an.",
			debts: "Keine Schuld. Erfasse eine mit „Neu“."
		},
		row: {
			treeLabel: "Requirements-Baum. Pfeile bewegen und klappen, Home und End springen, Enter öffnet die Datei.",
			state: {
				todo: "offen",
				doing: "in Arbeit",
				done: "erledigt",
				blocked: "wartet",
				raw: "nicht ausformuliert",
				wontfix: "verworfen"
			},
			next: (state) => `als Nächstes, ${state}`,
			progress: {
				criteria: (done, total) => `${done} von ${total} Kriterien abgehakt`,
				units: (done, total) => `${done} von ${total} geliefert`
			},
			triage: {
				"needs-triage": "Triage",
				"needs-info": "Frage offen",
				"ready-for-human": "für dich"
			},
			review: "◎ Review offen",
			unmet: "Nicht erfüllt",
			waitsFor: (slug) => `wartet auf ${slug}`,
			bug: "Bug",
			due: (date) => `fällig ${date}`,
			noDue: "ohne Datum",
			size: (size) => `Größe ${size}`,
			debtState: {
				open: "offen",
				accepted: "akzeptiert",
				paid: "bezahlt",
				superseded: "abgelöst"
			},
			expand: "Aufklappen",
			collapse: "Zuklappen",
			finished: (count) => `✓ ${count}`,
			showFinished: (count) => count === 1 ? "1 erledigten Eintrag zeigen" : `${count} erledigte Einträge zeigen`,
			hideFinished: (count) => count === 1 ? "1 erledigten Eintrag ausblenden" : `${count} erledigte Einträge ausblenden`,
			finishedEntries: (count) => count === 1 ? "✓ 1 erledigter Eintrag" : `✓ ${count} erledigte Einträge`,
			openHint: `Klick öffnet die Datei ${h.inEditor}`
		},
		check: {
			title: (errors, warnings) => `Die Prüfung meldet ${errors === 1 ? "1 Fehler" : `${errors} Fehler`} und ${warnings === 1 ? "1 Warnung" : `${warnings} Warnungen`}`,
			hint: "Klick auf eine Meldung öffnet die Datei.",
			failed: "Prüfung des Work Store gescheitert",
			severity: {
				error: "Fehler",
				warning: "Warnung"
			},
			findings: {
				"invalid-record": ({ message }) => message,
				"invalid-parent": ({ parent, type }) => `${type} hat den ungültigen Eltern-Eintrag ${parent}. Verschiebe den Eintrag oder entferne seinen Eltern-Eintrag.`,
				"unknown-blocker": ({ blocker }) => `blocked_by nennt „${blocker}“, das der Work Store nicht führt. Korrigiere die ID oder entferne sie.`,
				"unknown-ref": ({ ref }) => `refs nennt „${ref}“, das auf kein Dokument und keine Entscheidung zeigt. Nenne eine Markdown-Datei unter docs/, etwa docs/brief.md, oder eine Entscheidung als ADR-NNNN.`,
				"unknown-debt": ({ debt }) => `pays nennt „${debt}“, das keine Schuld des Work Store ist. Korrigiere die ID oder entferne pays.`,
				"blocker-cycle": ({ members }) => `blocked_by von ${members.join(", ")} blockieren sich im Kreis. Entferne Einträge, bis keiner auf sich selbst wartet.`,
				"unknown-line-prefix": ({ line, criterion, prefixes }) => `Zeile „${line}“ unter dem Kriterium „${criterion}“ hat kein bekanntes Präfix. Beginne sie mit ${prefixes.map((prefix) => `„- ${prefix}:“`).join(", ")}.`,
				"too-many-criteria": ({ count, limit }) => `${count} Kriterien, mehr als ${limit}. Teile den Eintrag nach seinen Verhaltensweisen.`,
				"debt-without-trigger": ({ triggers }) => `Die Schuld nennt keinen trigger und erreicht so keinen Agenten. Setze trigger: auf eines von ${triggers.join(", ")}.`,
				"read-debt-without-paths": () => "Der trigger read braucht die Dateien, bei deren Lesen die Schuld auftaucht. Setze paths: auf ihre Globs oder streiche read."
			}
		},
		uncommitted: {
			title: (count, workDir) => count === 1 ? `1 uncommittete Datei unter ${workDir}/` : `${count} uncommittete Dateien unter ${workDir}/`,
			hint: `${name} committet nichts. Der Knopf öffnet ${h.sourceControl} oder schließt sie, wenn sie offen ist.`,
			show: "Source Control zeigen",
			failed: "Uncommittete Dateien nicht gezählt"
		},
		detailsFailed: "Befunde und uncommittete Dateien nicht gelesen",
		failed: {
			open: (id) => `${id} nicht geöffnet`,
			done: (id) => `${id} nicht erledigt`,
			sourceControl: "Source Control nicht geöffnet"
		},
		capture: {
			title: "Neu erfassen",
			description: `Idee, Bug und Schuld starten eine Agent-Session in einem neuen Tab, mit dem Prompt aus den ${h.settingsName}.`,
			label: "Eine Zeile",
			placeholder: "Die Idee, der Fehler oder die Schuld",
			kinds: {
				idea: "Idee",
				bug: "Bug",
				debt: "Schuld"
			},
			todo: "Todo anlegen …",
			cancel: "Abbrechen",
			failed: "Agent-Session nicht gestartet"
		},
		settingFault: {
			promptEmpty: (setting) => `Die Einstellung ${setting} ist leer. Trage in ${h.settingsPlace} einen Prompt mit {text} ein.`,
			promptWithoutText: (setting) => `Die Einstellung ${setting} enthält kein {text}, die Eingabe ginge verloren. Ergänze {text} in ${h.settingsPlace}.`,
			notText: (setting) => `Die Einstellung ${setting} ist kein Text. Korrigiere sie in ${h.settingsPlace}.`,
			unknownAgent: (setting, value, known) => `Die Einstellung ${setting} ist „${value}“, erwartet eines von ${known.join(", ")}. Korrigiere sie in ${h.settingsPlace}.`,
			effortWithoutModel: (effort, model) => `Die Einstellung ${effort} ist gesetzt, ${model} aber leer: Ein Effort braucht ein Model. Setze ${model} oder leere ${effort} in ${h.settingsPlace}.`
		},
		markDone: "Erledigt",
		markDoneHint: "Setzt das Todo auf erledigt, committet nichts",
		todoForm: {
			title: "Todo anlegen",
			description: `Legt ein Todo im Work Store an, Quelle ${name}. ${name} committet nichts.`,
			work: "Arbeit",
			workPlaceholder: "Was ist zu tun?",
			due: "Due",
			dueHint: "Der Tag, ab dem es fällig ist.",
			when: "When",
			whenPlaceholder: "Auf welches Ereignis wartet es?",
			whenHint: "Ohne Due: Wiedervorlage in 182 Tagen.",
			measures: "Maßnahmen",
			measuresHint: "Eine Zeile je Maßnahme, darf leer bleiben.",
			cancel: "Abbrechen",
			submit: "Anlegen",
			failed: "Todo nicht angelegt"
		},
		move: "Verschieben",
		moveHint: "Gibt dem Eintrag eine neue ID, auch umbenennen",
		moveForm: {
			title: "Verschieben oder umbenennen",
			newId: "Neue ID",
			newIdHint: `Der Unterbaum zieht mit, jedes blocked_by, pays und refs darauf folgt. Erwähnungen im Fließtext bleiben stehen. ${name} committet nichts.`,
			cancel: "Abbrechen",
			submit: "Verschieben",
			failed: "Nicht verschoben"
		},
		remove: "Löschen",
		removeHint: "Löscht den Eintrag samt Unterbaum, fragt vorher",
		removeForm: {
			title: "Löschen?",
			goes: (count) => count === 1 ? "Dieser Eintrag geht" : `Geht mit: ${count} Einträge`,
			hint: `Löschen nimmt den Unterbaum mit und wird verweigert, solange ein blocked_by darauf zeigt. ${name} committet nichts.`,
			debtHint: "Eine Schuld zu löschen wird auch verweigert, solange ein pays oder refs sie nennt.",
			cancel: "Abbrechen",
			submit: "Löschen",
			failed: "Nicht gelöscht"
		},
		requestFailed: `${h.failed} ${h.reopenMarker}`
	},
	shell: {
		work: "Arbeit",
		pages: "Seiten",
		back: "Zur Ebene darüber",
		crumbs: "Ort",
		waiting: "warten auf dich",
		waitingHint: "Agenten warten auf deine Antwort. Öffnet Läufe.",
		project: "Projekt",
		skills: "Skills",
		agents: "Agenten",
		operator: "Operator",
		operatorHint: "Beantwortet Fragen zum Projekt und nimmt mit dir Änderungen vor."
	},
	evolution: {
		title: "Evolution",
		coach: "Coach",
		hint: "Wertet vergangene Läufe aus und schlägt Verbesserungen vor.",
		loading: "Evolution wird gelesen …",
		setup: "Evolution ist aus. Mit Operator einrichten.",
		pending: (file) => `${file} wartet auf deine Antwort. Antworte im Terminal des Coachs.`,
		starting: "Coach wird gestartet …",
		started: "Coach gestartet.",
		failed: "Coach konnte nicht starten.",
		next: "Prüfe Projekteinstellungen und Runner und versuche es dann erneut.",
		off: "Aus",
		"on-demand": "Auf Anfrage",
		"after-run": "Nach jedem zusammengeführten Lauf",
		threshold: (n) => n === 1 ? "Nach 1 Eintrag" : `Nach ${n} Einträgen`,
		autonomy: (n) => `Autonomiestufe ${n}`,
		level: {
			2: "Der Coach schlägt Änderungen vor. Du entscheidest.",
			3: "Der Coach kann bessere Einstellungen für Agent, Modell oder Aufwand nach der Messung übernehmen. Über andere Änderungen entscheidest du."
		}
	},
	companion: {
		title: "Companion",
		hint: "Begleitet eine laufende Session und weist dich auf Probleme hin.",
		intro: "Ein zweiter Agent liest nach jedem Beitrag das Transkript der Session und die Projektunterlagen und sagt nur dir, was nicht passt. Er kostet etwa so viel wie der Operator.",
		consent: "Mit dem Start erlaubst du ihm, beides zu lesen.",
		question: "Welche Session soll der Companion begleiten?",
		onlyHere: "Nur Sessions dieses Projekts werden angezeigt.",
		loading: "Laufende Sessions werden gelesen …",
		readFailed: "Laufende Sessions nicht lesbar",
		readNext: "Lies die Sessions erneut.",
		readAgain: "Erneut lesen",
		emptyTitle: "Keine Session läuft",
		emptyText: "In keinem Terminal dieses Projekts ist eine Agent-Session offen. Starte den Operator, um über dein Projekt zu sprechen. Seine Session erscheint dann hier, und du kannst einen Companion hinzunehmen.",
		startOperator: "Operator starten",
		start: "Companion starten",
		starting: "Companion wird gestartet …",
		startedBeside: (session) => `Companion in einem Terminal neben „${session}“ gestartet.`,
		startedInTab: (session) => `Companion in einem eigenen Tab gestartet, weil ${h.name} ihn nicht neben „${session}“ öffnen konnte. Er begleitet die Session von dort.`,
		launchFailed: "Der Companion ließ sich nicht starten.",
		sessionEnded: "Die Session ist beendet, oder in ihr läuft kein Agent mehr.",
		sessionEndedNext: "Wähle eine laufende Session und versuche es erneut.",
		requestFailed: h.failed,
		launchNext: `Prüfe ${h.inRunner}, ob sich neben der Session ein Companion geöffnet hat. Falls nicht, versuche es erneut.`
	},
	views: {
		label: "Ansicht",
		map: "Karte",
		list: "Liste"
	},
	setupNote: {
		title: `${name} ist noch nicht installiert`,
		run: "Führe in einem Terminal dieser App im Ordner deines Projekts aus:",
		install: `npm install -g ${name}`,
		init: `oxo init`,
		open: `Öffne danach „${name}“ in der Befehlspalette.`
	},
	pane: {
		starting: `oxo ui wird für dieses Projekt gestartet …`,
		connecting: `Verbindung zu oxo ui wird aufgebaut …`,
		connected: `Mit oxo ui verbunden`,
		retry: "Erneut versuchen",
		noProject: "Der Ordner dieses Space liegt in keinem Git-Repository.",
		noProjectNext: "Den Bereich in einem Space öffnen, dessen Ordner ein Projekt ist, oder den Ordner des Space ändern.",
		remote: "Dieser Space läuft auf einer anderen Maschine; der Bereich bedient nur Projekte auf diesem Computer.",
		remoteNext: "Den Bereich in einem Space auf diesem Computer öffnen.",
		notInstalled: `Der Bereich weiß nicht, wie er oxo ui startet.`,
		notInstalledNext: `oxo init in einem Terminal dieser App ausführen, dann erneut versuchen.`,
		startFailed: `oxo ui ließ sich nicht starten.`,
		startFailedNext: `oxo init in einem Terminal dieser App erneut ausführen, dann erneut versuchen.`,
		ended: `oxo ui endete, bevor es das Projekt bediente.`,
		endedNext: "Die Ursache beheben, die seine letzten Zeilen nennen, dann erneut versuchen.",
		silent: `oxo ui startete, gab aber keine Adresse aus.`,
		silentNext: "Sein Terminal mit dem Befehl unten beenden, dann erneut versuchen.",
		noAnswer: `oxo ui antwortet nicht.`,
		noAnswerNext: "Sein Terminal mit dem Befehl unten beenden, dann erneut versuchen.",
		failed: "Der Bereich stieß auf einen unerwarteten Fehler.",
		failedNext: "Erneut versuchen; das Detail unten nennt die Ursache.",
		pending: `Diese Ansicht wird in diesem Bereich noch nicht gezeichnet; eine spätere Version von ${name} bringt sie hierher.`,
		loadingView: "Diese Ansicht lädt …",
		viewFailed: "Diese Ansicht konnte ihre Daten nicht lesen.",
		viewFailedNext: "Erneut versuchen; das Detail oben nennt die Ursache."
	},
	agentName,
	unknownAgent: "Agent",
	map: {
		reviewSign: "◎ Review offen",
		reviewsOpen: (count) => count === 1 ? "◎ 1 Review offen" : `◎ ${count} Reviews offen`,
		reviewsHint: "Springt zum nächsten Stern mit offenem Review",
		composeRunHint: "Stellt einen Lauf aus den offenen Stories dieses Features zusammen",
		badge: {
			session: "Session",
			live: (what, state) => state === null ? what : `${what} · ${state}`,
			agents: (count) => count === 1 ? "1 Agent" : `${count} Agenten`,
			failed: (reason) => `Worker der Läufe nicht gelesen: ${reason} Die Karte fragt bei der nächsten Änderung eines Agenten erneut; bleibt das, ${h.ifItStays}.`
		},
		focusFailed: (agent, reason) => `Ort von „${agent}“ unbekannt, sein Logo kann falsch sitzen. ${reason}`,
		agents: {
			title: "Agenten",
			count: (count) => `Agenten ${count}`,
			hint: "Agenten in diesem Workspace ohne Work Item auf der Karte: ein- oder ausklappen",
			loading: "Lädt die Agenten …",
			empty: `Kein Agent ohne Work Item. Agenten, die du ${h.inRunner} startest, erscheinen hier.`,
			untitled: "Agent ohne Titel",
			noTerminal: `${h.runner} nennt kein Terminal, Einblick nicht möglich`,
			failed: (reason) => `Agenten nicht gelesen: ${reason} ${h.agentsFailedNext}`
		},
		kinds: {
			project: "Projekt",
			epic: "Epic",
			feature: "Feature"
		},
		caption: (done, total, next) => `${done} von ${total} erledigt · ${next} als Nächstes`,
		reached: (total) => `Alle ${total} erledigt · Ziel erreicht`,
		empty: "Auf dieser Ebene ist noch nichts geplant. Ihre Stories und Features erscheinen hier.",
		back: "Zurück",
		backArrow: "← ",
		crumbs: "Ebenen",
		crumbSep: "›",
		cut: "…",
		field: (title) => `Karte ${title}`,
		ring: (done, total) => `${done} von ${total}`,
		tip: (parts) => parts.join(" · "),
		deliveries: {
			open: "offen",
			built: "gebaut",
			verified: "verifiziert",
			unmet: "nicht erfüllt",
			accepted: "abgenommen"
		},
		starLabel: (title, tip) => `${title} · ${tip}`,
		errorTitle: "Die Karte ließ sich nicht zeichnen.",
		unknownBlocker: (item, blocker) => `${item} nennt ${blocker} als Blocker. Dieses Work Item fehlt im Work Store.`,
		missingLevel: (level) => `Im Work Store fehlt ein Epic oder Feature mit der ID ${level}.`,
		invalidLevel: (level, type) => `${level} hat den Typ ${type}. Eine Kartenebene braucht ein Epic oder Feature.`,
		errorNext: "Das genannte Work Item korrigieren, dann diesen Editor erneut öffnen.",
		horizontal: "Waagrecht",
		motion: "Bewegung",
		reload: "Neu laden",
		reloading: "Wird neu geladen …",
		refreshInterval: "Aktualisierungsintervall",
		refreshOff: "Aus",
		refreshSeconds: (seconds) => `${seconds} s`,
		trackerEmpty: "Der Issue-Tracker enthält keine Work Items. Lege ein Issue an und lade die Karte neu.",
		pulse: {
			button: "Puls-Regler",
			eyebrow: "Puls",
			title: "Takt der Bahnen",
			fields: {
				length: {
					label: "Länge",
					unit: "px"
				},
				speed: {
					label: "Tempo",
					unit: "px/s"
				},
				gap: {
					label: "Abstand",
					unit: "px"
				},
				core: {
					label: "Kern",
					unit: "px"
				},
				glow: {
					label: "Schein",
					unit: "px"
				},
				opacity: {
					label: "Deckkraft",
					unit: ""
				}
			},
			range: (min, max) => `${min} bis ${max}`,
			longerThanGap: "Länge höchstens Abstand",
			reset: "Zurücksetzen",
			close: "Schließen"
		},
		keys: "Pfeile: nächster Stern · Enter: öffnen · Esc: schließen, eine Ebene hoch · Doppelklick ins Feld: Ruhelage",
		saveFailed: (reason) => `Einstellung nicht gespeichert: ${reason}`,
		agentState: {
			working: "● arbeitet",
			waiting: "? wartet auf dich",
			blocked: "! blockiert",
			done: "✓ fertig"
		},
		peek: {
			open: "Einblick",
			openHint: "Zeigt die letzten Zeilen des Terminals, ohne den Tab zu wechseln",
			title: (name) => `Einblick: ${name}`,
			loading: "Lädt die letzten Zeilen …",
			empty: "Das Terminal hat noch nichts ausgegeben.",
			denied: h.peekDenied,
			errorTitle: "Terminal nicht gelesen",
			errorNext: `Schließ den Einblick und öffne ihn erneut, oder wechsle ${h.inTabs} zum Terminal.`,
			toTerminal: "Zum Terminal",
			close: "Schließen",
			lines: "Letzte Zeilen des Terminals, nur lesend"
		},
		node: {
			label: (title) => `Knoten ${title}`,
			states: {
				closed: "erledigt",
				free: "frei",
				blocked: "blockiert"
			},
			progress: (done, total) => `${done} von ${total} Kriterien abgehakt`,
			waitsFor: (names) => names.length === 0 ? "durch seine Disposition für dich zurückgehalten" : `wartet auf ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`}`,
			frees: (titles) => `gibt frei: ${titles.join(", ")}`,
			open: "Öffnen",
			openHint: `Öffnet die Datei ${h.inEditor}`,
			openFailed: (id) => `${id} ließ sich nicht öffnen.`,
			close: "Schließen",
			terminal: "Terminal zeigen",
			terminalHint: `Holt das Terminal des Agenten ${h.inRunner} nach vorn`,
			terminalFailed: `Das Terminal kam nicht nach vorn. Wechsle ${h.inTerminalTabs} zu ihm.`,
			terminalNotFocused: `${h.runner} wechselte nicht zum Terminal; eine andere Ansicht nahm den Fokus. Erneut versuchen.`
		},
		unknownAnswer: (method) => `plugin.request ${method}: Der Worker antwortet in einer Form, die dieser Editor nicht kennt. ${h.unknownAnswerNext}`,
		requestFailed: `${h.failed} ${h.reopen}`
	}
});
function germanTexts(host) {
	return textsWith(phrasesOf(host));
}
// src/host/plugin-ui/texts/index.ts
/** The host's texts for its UI language, a BCP-47 tag such as de-DE; English for any other. */
function textsFor(locale, host) {
	return locale.split("-")[0]?.toLowerCase() === "de" ? germanTexts(host) : englishTexts(host);
}
// src/host/plugin-ui/frame.ts
let transport;
let texts;
function connect(host) {
	transport = host;
	texts = textsFor(host.locale, host.identity);
}
function messageOf(error) {
	return error instanceof Error ? error.message : String(error);
}
// src/host/plugin-ui/binding/identity.ts
const orca$1 = {
	kind: "plugin",
	name: "Orca",
	command: "orca"
};
// src/host/plugin-ui/binding/theme.ts
const theme = `
:root {
  --oxo-accent: var(--orca-accent);
  --oxo-background: var(--orca-background);
  --oxo-border: var(--orca-border);
  --oxo-card: var(--orca-card);
  --oxo-destructive: var(--orca-destructive);
  --oxo-destructive-foreground: var(--orca-destructive-foreground);
  --oxo-foreground: var(--orca-foreground);
  --oxo-muted: var(--orca-muted);
  --oxo-muted-foreground: var(--orca-muted-foreground);
  --oxo-popover: var(--orca-popover);
  --oxo-primary: var(--orca-primary);
  --oxo-primary-foreground: var(--orca-primary-foreground);
  --oxo-ring: var(--orca-ring);
  --oxo-secondary: var(--orca-secondary);
  --oxo-warning: var(--orca-warning);
}
`;
// src/host/plugin-ui/binding/frame.ts
function editorTransport(frame) {
	const marker = frame.document;
	return {
		identity: orca$1,
		locale: frame.locale,
		theme,
		request: (...args) => frame.plugin.request(...args),
		on: (event, handler) => frame.plugin.on(event, handler),
		onWorkspace: (handler) => frame.on("workspace.changed", ({ context }) => {
			if (context?.workspaceId !== void 0) handler(context.workspaceId);
		}),
		readMarker: marker && (async () => {
			const { content } = await marker.get();
			return content.kind === "text" ? content.text : "";
		}),
		followFontSize: (style) => followEditorFontSize(frame, style)
	};
}
/** The frame keeps one subscription for its lifetime, across all project pages. */
async function followEditorFontSize(frame, rootStyle) {
	const defaultSize = "13px";
	const method = "editor.readTypography";
	const event = "editor.typography.changed";
	const useDefault = (reason) => {
		rootStyle.fontSize = defaultSize;
		console.warn(`Editor font size: ${reason}. Using 13 px.`);
	};
	const apply = (source, typography) => {
		const size = typography?.fontSize;
		if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) {
			useDefault(`${source} returned no usable font size`);
			return;
		}
		rootStyle.fontSize = `${size}px`;
	};
	rootStyle.fontSize = defaultSize;
	const host = frame.host;
	if (!host?.has(method)) {
		useDefault(`${method} is unavailable in this Orca editor`);
		return;
	}
	let changed = false;
	frame.on(event, (typography) => {
		changed = true;
		apply(event, typography);
	});
	let initial;
	try {
		initial = await host.call(method);
	} catch (error) {
		if (!changed) useDefault(`${method} failed: ${messageOf(error)}`);
		return;
	}
	if (!changed) apply(method, initial);
}
// src/host/plugin-ui/binding/start.ts
connect(editorTransport(orca));
// src/host/ui-facade.contract/map-settings.ts
const REFRESH_SECONDS = [
	0,
	5,
	10,
	30,
	60
];
/** The pulse of a project without stored map settings, and after "Reset". */
const DEFAULT_PULSE = {
	length: 90,
	speed: 70,
	gap: 300,
	core: 1.6,
	glow: 5,
	opacity: .1
};
/** The range of each value of the pulse, and the step of its field in the pulse controls. */
const PULSE_LIMITS = {
	length: {
		min: 10,
		max: 1e3,
		step: 5
	},
	speed: {
		min: 5,
		max: 500,
		step: 5
	},
	gap: {
		min: 40,
		max: 2e3,
		step: 10
	},
	core: {
		min: .5,
		max: 8,
		step: .1
	},
	glow: {
		min: 0,
		max: 30,
		step: .5
	},
	opacity: {
		min: 0,
		max: 1,
		step: .01
	}
};
/** The order of the pulse's values, in the stored settings and the pulse controls. */
const PULSE_KEYS = [
	"length",
	"speed",
	"gap",
	"core",
	"glow",
	"opacity"
];
/**
* The first value of `pulse` that is no number within its `PULSE_LIMITS`, then `length` when it
* exceeds `gap` (the tail of one pulse would reach into the next); null when every value holds.
*/
function pulseFault(pulse) {
	for (const key of PULSE_KEYS) {
		const value = pulse[key];
		const { min, max } = PULSE_LIMITS[key];
		if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) return {
			key,
			kind: "range"
		};
	}
	return pulse.length > pulse.gap ? {
		key: "length",
		kind: "longerThanGap"
	} : null;
}
/** What a project without stored map settings gets: the project level, upright, with motion, the default pulse. */
const DEFAULT_MAP_SETTINGS = {
	level: null,
	horizontal: false,
	motion: true,
	pulse: DEFAULT_PULSE,
	refreshSeconds: 30
};
function parseRefreshSeconds(value) {
	const seconds = REFRESH_SECONDS.find((seconds) => seconds === value);
	if (seconds === void 0) throw new Error(`map settings: refreshSeconds must be one of ${REFRESH_SECONDS.join(", ")}, got ${JSON.stringify(value)}`);
	return seconds;
}
// src/host/ui-facade.contract/companion.ts
const companionRequests = { launch: "companion.launch" };
// src/host/ui-facade.contract/skills.ts
const skillRequests = {
	list: "skills.list",
	remove: "skills.remove"
};
// src/host/ui-facade.contract/start.ts
const startRequests = {
	startPipelines: "start.pipelines",
	startSettings: "start.settings",
	startTalk: "start.talk",
	sessionLaunch: "session.launch",
	sessionsList: "sessions.list"
};
/** Posted by the worker: a single session started or its terminal was closed; ask `sessions.list`. */
const sessionsChanged = "sessions.changed";
// src/host/ui-facade.contract/editor-state.ts
const editorStateRequests = {
	editorState: "editor.state",
	editorSaveState: "editor.saveState"
};
/** How the editor opens on the first start. */
const FIRST_EDITOR_STATE = {
	page: "map",
	list: {
		tab: "tree",
		query: "",
		open: null
	},
	run: null,
	lastStart: null,
	startChoice: null,
	composing: null
};
// src/host/ui-facade.contract/pipelines.ts
const pipelineRequests = {
	pipelinesSetups: "pipelines.setups",
	pipelinesSave: "pipelines.save"
};
// src/host/ui-facade.contract/project-settings.ts
const projectSettingsRequests = {
	agents: "agents.settings",
	saveAgents: "agents.save",
	evolution: "project.evolution",
	coach: "coach.launch",
	read: "project.settings",
	launch: "operator.launch"
};
const roleKeys = {
	operator: {
		agent: "operatorAgent",
		model: "operatorModel",
		effort: "operatorEffort"
	},
	companion: {
		agent: "companionAgent",
		model: "companionModel",
		effort: "companionEffort"
	},
	coach: {
		agent: "coachAgent",
		model: "coachModel",
		effort: "coachEffort"
	}
};
// src/host/ui-facade.contract/requirements.ts
const requirementRequests = {
	details: "requirements.details",
	open: "requirements.open",
	todoAdd: "requirements.todoAdd",
	todoDone: "requirements.todoDone",
	move: "requirements.move",
	remove: "requirements.remove",
	capture: "requirements.capture",
	sourceControl: "requirements.sourceControl"
};
/**
* How often the page asks `requirements.details` again while it is in sight: a commit changes no
* file of the work store, so no `work.changed` tells of it.
*/
const DETAILS_EVERY_MS = 5e3;
const captureKinds = [
	"idea",
	"bug",
	"debt"
];
// src/host/ui-facade.contract/runs.ts
const runsRequests = {
	runsList: "runs.list",
	runsPoints: "runs.points",
	runsActions: "runs.actions",
	runsNow: "runs.now",
	runsMerge: "runs.merge",
	runsStart: "runs.start",
	runsOffer: "runs.offer",
	runsCheck: "runs.check",
	runsPreview: "runs.preview",
	runsRead: "runs.read"
};
// src/host/ui-facade.contract/index.ts
/** How often the editor renews `work.watch`; the worker ends a watch unrenewed for three times as long. */
const WATCH_RENEWAL_MS = 6e4;
/** What the worker posts to the editor on its own. */
const events = {
	workChanged: "work.changed",
	/** One or more agents changed state; ask `work.live`. */
	agentStateChanged: "agent-state.changed",
	/** An agent moved to another work item, or its place became unclear or clear again; ask `work.live`. */
	focusChanged: "focus.changed"
};
const requests = {
	workList: "work.list",
	pluginLog: "plugin.log",
	workWatch: "work.watch",
	projectFocused: "project.focused",
	contextOpen: "context.open",
	mapSettings: "map.settings",
	mapSaveSettings: "map.saveSettings",
	itemOpen: "item.open",
	workLive: "work.live",
	terminalFocus: "terminal.focus",
	terminalPeek: "terminal.peek",
	hostCapabilities: "host.capabilities"
};
// src/host/plugin-ui/companion/css.ts
const COMPANION_CSS = `
.companion-page{overflow-wrap:anywhere;padding-block:clamp(20px,4vw,48px)}
.companion-article{box-sizing:border-box;width:min(100%,760px);margin-inline:auto;display:flex;flex-direction:column;gap:16px}
.companion-article h1{margin:0;font-size:clamp(1.6rem,3vw,2.4rem)}
.companion-article p{margin:0}
.companion-sessions{border:0;margin:0;padding:0;min-width:0;display:grid;gap:8px}
.companion-sessions legend{padding:0;margin-bottom:4px;font-size:1.05rem;font-weight:600}
.companion-session{display:flex;align-items:center;gap:12px;min-height:48px;box-sizing:border-box;padding:10px 14px;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);cursor:pointer}
.companion-session:hover{background:var(--oxo-accent)}
.companion-session:has(:checked){border-color:var(--oxo-primary)}
.companion-session:has(:focus-visible){outline:2px solid var(--oxo-ring);outline-offset:2px}
.companion-session input{flex:none;width:16px;height:16px;margin:0;accent-color:var(--oxo-primary)}
.companion-session input:focus-visible{outline:none}
.companion-session-name{flex:1;min-width:0;display:grid;gap:2px}
.companion-session-name b{font-weight:600}
.companion-sessions:disabled .companion-session{cursor:default;opacity:.7}
.companion-state{display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.companion-start{align-self:flex-start}
.companion-start:disabled{cursor:default}
.companion-start[hidden]{display:none}
.companion-start[aria-disabled=true]{cursor:progress;opacity:.7}
`;
// src/host/plugin-ui/element.ts
/** A new element of the editor with its class, none for "", and its text. */
function element(tag, className, text) {
	const node = document.createElement(tag);
	if (className !== "") node.className = className;
	if (text !== void 0) node.textContent = text;
	return node;
}
function el(tag, className, ...children) {
	const node = document.createElement(tag);
	node.className = className;
	node.append(...children);
	return node;
}
/** A `<button type="button">` that calls `press` on a click. */
function button(className, press, ...children) {
	const node = el("button", className, ...children);
	node.type = "button";
	node.addEventListener("click", press);
	return node;
}
/** A loading message announced without moving focus. */
function loadingNote(text) {
	const note = el("div", "a-note", el("span", "a-spin"), text);
	note.setAttribute("role", "status");
	return note;
}
/** Marks a dialog node so a redraw can restore its focus or scroll position. */
function keyed$1(node, key) {
	node.dataset.key = key;
	return node;
}
// src/host/plugin-ui/map/agent-logo.ts
const SVG_NS$2 = "http://www.w3.org/2000/svg";
function svg$1(tag, attrs, ...children) {
	const node = document.createElementNS(SVG_NS$2, tag);
	for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
	node.append(...children);
	return node;
}
/** Claude's starburst on a 24×24 grid. */
const CLAUDE = "M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z";
/** OpenAI's knot on a 24×24 grid, cut out by the even-odd rule. */
const OPENAI = "M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z";
/** Gemini's four-pointed star on a 65×65 grid. */
const GEMINI_STAR = "M32.447 0c.68 0 1.273.465 1.439 1.125a38.904 38.904 0 001.999 5.905c2.152 5 5.105 9.376 8.854 13.125 3.751 3.75 8.126 6.703 13.125 8.855a38.98 38.98 0 005.906 1.999c.66.166 1.124.758 1.124 1.438 0 .68-.464 1.273-1.125 1.439a38.902 38.902 0 00-5.905 1.999c-5 2.152-9.375 5.105-13.125 8.854-3.749 3.751-6.702 8.126-8.854 13.125a38.973 38.973 0 00-2 5.906 1.485 1.485 0 01-1.438 1.124c-.68 0-1.272-.464-1.438-1.125a38.913 38.913 0 00-2-5.905c-2.151-5-5.103-9.375-8.854-13.125-3.75-3.749-8.125-6.702-13.125-8.854a38.973 38.973 0 00-5.905-2A1.485 1.485 0 010 32.448c0-.68.465-1.272 1.125-1.438a38.903 38.903 0 005.905-2c5-2.151 9.376-5.104 13.125-8.854 3.75-3.749 6.703-8.125 8.855-13.125a38.972 38.972 0 001.999-5.905A1.485 1.485 0 0132.447 0z";
/** The blobs of colour the star lets through. */
const GEMINI_BLOBS = [
	{
		d: "M-5.859 50.734c7.498 2.663 16.116-2.33 19.249-11.152 3.133-8.821-.406-18.131-7.904-20.794-7.498-2.663-16.116 2.33-19.25 11.151-3.132 8.822.407 18.132 7.905 20.795z",
		fill: "#FFE432",
		blur: [
			-19.824,
			13.152,
			39.274,
			43.217
		],
		deviation: 2.46
	},
	{
		d: "M27.433 21.649c10.3 0 18.651-8.535 18.651-19.062 0-10.528-8.35-19.062-18.651-19.062S8.78-7.94 8.78 2.587c0 10.527 8.35 19.062 18.652 19.062z",
		fill: "#FC413D",
		blur: [
			-15.001,
			-40.257,
			84.868,
			85.688
		],
		deviation: 11.891
	},
	{
		d: "M20.184 82.608c10.753-.525 18.918-12.244 18.237-26.174-.68-13.93-9.95-24.797-20.703-24.271C6.965 32.689-1.2 44.407-.519 58.337c.681 13.93 9.95 24.797 20.703 24.271z",
		fill: "#00B95C",
		blur: [
			-20.776,
			11.927,
			79.454,
			90.916
		],
		deviation: 10.109
	},
	{
		d: "M20.184 82.608c10.753-.525 18.918-12.244 18.237-26.174-.68-13.93-9.95-24.797-20.703-24.271C6.965 32.689-1.2 44.407-.519 58.337c.681 13.93 9.95 24.797 20.703 24.271z",
		fill: "#00B95C",
		blur: [
			-20.776,
			11.927,
			79.454,
			90.916
		],
		deviation: 10.109
	},
	{
		d: "M30.954 74.181c9.014-5.485 11.427-17.976 5.389-27.9-6.038-9.925-18.241-13.524-27.256-8.04-9.015 5.486-11.428 17.977-5.39 27.902 6.04 9.924 18.242 13.523 27.257 8.038z",
		fill: "#00B95C",
		blur: [
			-19.845,
			15.459,
			79.731,
			81.505
		],
		deviation: 10.109
	},
	{
		d: "M67.391 42.993c10.132 0 18.346-7.91 18.346-17.666 0-9.757-8.214-17.667-18.346-17.667s-18.346 7.91-18.346 17.667c0 9.757 8.214 17.666 18.346 17.666z",
		fill: "#3186FF",
		blur: [
			29.832,
			-11.552,
			75.117,
			73.758
		],
		deviation: 9.606
	},
	{
		d: "M-13.065 40.944c9.33 7.094 22.959 4.869 30.442-4.972 7.483-9.84 5.987-23.569-3.343-30.663C4.704-1.786-8.924.439-16.408 10.28c-7.483 9.84-5.986 23.57 3.343 30.664z",
		fill: "#FBBC04",
		blur: [
			-38.583,
			-16.253,
			78.135,
			78.758
		],
		deviation: 8.706
	},
	{
		d: "M34.74 51.43c11.135 7.656 25.896 5.524 32.968-4.764 7.073-10.287 3.779-24.832-7.357-32.488C49.215 6.52 34.455 8.654 27.382 18.94c-7.072 10.288-3.779 24.833 7.357 32.49z",
		fill: "#3186FF",
		blur: [
			8.107,
			-5.966,
			78.877,
			77.539
		],
		deviation: 7.775
	},
	{
		d: "M54.984-2.336c2.833 3.852-.808 11.34-8.131 16.727-7.324 5.387-15.557 6.631-18.39 2.78-2.833-3.853.807-11.342 8.13-16.728 7.324-5.387 15.558-6.631 18.39-2.78z",
		fill: "#749BFF",
		blur: [
			13.587,
			-18.488,
			56.272,
			51.81
		],
		deviation: 6.957
	},
	{
		d: "M31.727 16.104C43.053 5.598 46.94-8.626 40.41-15.666c-6.53-7.04-21.006-4.232-32.332 6.274s-15.214 24.73-8.683 31.77c6.53 7.04 21.006 4.232 32.332-6.274z",
		fill: "#FC413D",
		blur: [
			-15.526,
			-31.297,
			70.856,
			69.306
		],
		deviation: 5.876
	},
	{
		d: "M8.51 53.838c6.732 4.818 14.46 5.55 17.262 1.636 2.802-3.915-.384-10.994-7.116-15.812-6.731-4.818-14.46-5.55-17.261-1.636-2.802 3.915.383 10.994 7.115 15.812z",
		fill: "#FFEE48",
		blur: [
			-14.168,
			20.964,
			55.501,
			51.571
		],
		deviation: 7.273
	}
];
const claude = {
	viewBox: "0 0 24 24",
	draw: () => [svg$1("path", {
		d: CLAUDE,
		fill: "#D97757"
	})]
};
/** In the text colour, as the host draws it, so it reads on light and dark. */
const openai = {
	viewBox: "0 0 24 24",
	draw: () => [svg$1("path", {
		d: OPENAI,
		fill: "currentColor",
		"fill-rule": "evenodd"
	})]
};
/** The four-pointed star as a mask over Gemini's blurred blobs of colour. */
const gemini = {
	viewBox: "0 0 65 65",
	draw(id) {
		const star = svg$1("mask", {
			id: `${id}-mask`,
			maskUnits: "userSpaceOnUse",
			x: 0,
			y: 0,
			width: 65,
			height: 65,
			style: "mask-type:alpha"
		}, svg$1("path", {
			d: GEMINI_STAR,
			fill: "#000"
		}));
		const filters = GEMINI_BLOBS.map((blob, i) => {
			const [x, y, width, height] = blob.blur;
			return svg$1("filter", {
				id: `${id}-f${i}`,
				x,
				y,
				width,
				height,
				filterUnits: "userSpaceOnUse",
				"color-interpolation-filters": "sRGB"
			}, svg$1("feGaussianBlur", { stdDeviation: blob.deviation }));
		});
		const blobs = GEMINI_BLOBS.map((blob, i) => svg$1("g", { filter: `url(#${id}-f${i})` }, svg$1("path", {
			d: blob.d,
			fill: blob.fill
		})));
		return [
			star,
			svg$1("g", { mask: `url(#${id}-mask)` }, ...blobs),
			svg$1("defs", {}, ...filters)
		];
	}
};
/** Any other agent: a ring with a dot in the muted text colour. */
const neutral = {
	viewBox: "0 0 24 24",
	draw: () => [svg$1("circle", {
		cx: 12,
		cy: 12,
		r: 9,
		fill: "none",
		stroke: "var(--oxo-muted-foreground)",
		"stroke-width": 2
	}), svg$1("circle", {
		cx: 12,
		cy: 12,
		r: 3,
		fill: "var(--oxo-muted-foreground)"
	})]
};
/** The host's names of the agents it starts, as roles and `agents.list` name them. */
const MARKS = {
	claude,
	codex: openai,
	antigravity: gemini,
	agy: gemini
};
/** The mark of `agent`, the neutral one for an agent the map does not know or the host does not name. */
function markOf$2(agent) {
	return (agent === null || !Object.hasOwn(MARKS, agent) ? void 0 : MARKS[agent]) ?? neutral;
}
/** How many logos the page has drawn: each one's masks and filters get ids of their own. */
let drawn = 0;
/** The logo of `agent` at `size` CSS pixels, named for screen readers and on hover; `agent` is null when the host does not name its kind. */
function agentLogo(agent, size = 16) {
	const name = agent === null ? texts.unknownAgent : texts.agentName(agent);
	const mark = markOf$2(agent);
	const node = document.createElementNS(SVG_NS$2, "svg");
	node.setAttribute("class", "agent-logo");
	node.setAttribute("viewBox", mark.viewBox);
	node.setAttribute("width", String(size));
	node.setAttribute("height", String(size));
	node.setAttribute("role", "img");
	node.setAttribute("aria-label", name);
	node.style.flex = "none";
	const title = document.createElementNS(SVG_NS$2, "title");
	title.textContent = name;
	node.append(title, ...mark.draw(`k-logo-${++drawn}`));
	return node;
}
// src/host/plugin-ui/map/live-model.ts
/**
* `answer` of `work.live` in the shape this editor draws, else null. The host reloads the editor on
* its own while a worker keeps its code until a restart, so the two may disagree on the shape.
*/
function readLiveWork(answer) {
	if (!isRecord(answer)) return null;
	if (answer.kind === "no-workspace") return answer;
	return answer.kind === "live" && isPart(answer.workers, "workers") && isPart(answer.agents, "agents") ? answer : null;
}
/** `answer` of `sessions.list` in the shape this editor draws, else null, like readLiveWork. */
function readSessions$1(answer) {
	if (!isRecord(answer)) return null;
	if (answer.kind === "no-workspace") return answer;
	return isPart(answer, "sessions") ? answer : null;
}
const isRecord = (value) => typeof value === "object" && value !== null;
/** A part of the answer: why it failed, or its list under the name of its kind, `list`. */
function isPart(part, list) {
	if (!isRecord(part)) return false;
	if (part.kind === "error") return typeof part.cause === "string";
	const entries = part[list];
	return part.kind === list && Array.isArray(entries) && entries.every(isRecord);
}
/**
* The inputs of the answers of `work.live` and `sessions.list`; a failed part, or no answer yet,
* holds nobody.
*/
function liveInputs(answer, sessions, stars) {
	const live = answer?.kind === "live" ? answer : null;
	return {
		workers: live?.workers.kind === "workers" ? live.workers.workers : [],
		sessions: sessions?.kind === "sessions" ? sessions.sessions : [],
		agents: live?.agents.kind === "agents" ? live.agents.agents : [],
		stars
	};
}
/**
* The agents at work, each at its item: an agent of the workspace at its focus, if that is a star,
* then the single sessions, then the workers of runs, whose task says where they are. Workers come
* last, newest last.
*/
function atWork(inputs) {
	const { workers, sessions, agents } = inputs;
	const working = new Set(workers.map((worker) => worker.terminal));
	const single = new Set(sessions.map((session) => session.terminal));
	const shown = new Set(inputs.stars);
	return [
		...agents.flatMap(({ terminal, agent, state, focus }) => terminal === null || working.has(terminal) || single.has(terminal) || focus === null || !shown.has(focus) ? [] : [{
			terminal,
			agent,
			state,
			step: null,
			at: focus
		}]),
		...sessionsAtWork(inputs, working),
		...workers.map(({ story, ...worker }) => ({
			...worker,
			at: story
		}))
	];
}
/**
* Each single session whose agent the host lists, at the agent's focus, and until a turn names an item
* at the one it started at.
*/
function sessionsAtWork({ sessions, agents, stars }, working) {
	const shown = new Set(stars);
	return sessions.flatMap(({ terminal, item, agent }) => {
		const listed = agents.find((other) => other.terminal === terminal);
		if (listed === void 0 || working.has(terminal)) return [];
		const at = listed.focus ?? item;
		if (!shown.has(at)) return [];
		return [{
			terminal,
			agent: listed.agent ?? agent,
			state: listed.state,
			step: null,
			at
		}];
	});
}
/** The badge of the star `id`: the last agent at work on it, a run's worker before others; null when none is. */
function badgeOf(inputs, id) {
	const found = atWork(inputs).filter((worker) => worker.at === id).at(-1);
	if (found === void 0) return null;
	const { at, ...badge } = found;
	return badge;
}
/** The kinds of the agents at work on an item below the door `id`, its own excluded. */
function agentsUnder(inputs, id) {
	return atWork(inputs).filter((worker) => worker.at.startsWith(`${id}/`)).map((worker) => worker.agent);
}
/** The most logos a door's sign of the agents below it shows; its text counts them all. */
const DOOR_LOGOS = 3;
/** The logos a door's sign shows for the kinds `agents` below it: each once, in order, at most `DOOR_LOGOS`. */
function doorLogos(agents) {
	return [...new Set(agents)].slice(0, DOOR_LOGOS);
}
/** The order of the agents list: who waits for the user first, then who works, then who is done. */
const ATTENTION = {
	blocked: 0,
	waiting: 1,
	working: 2,
	done: 3
};
/** Counts agents from the live map, including workers in run worktrees. */
function waitingAgentCount(answer) {
	if (answer?.kind !== "live" || answer.agents.kind !== "agents") return null;
	const states = /* @__PURE__ */ new Map();
	if (answer.workers.kind === "workers") for (const { terminal, state } of answer.workers.workers) states.set(terminal, state);
	let withoutTerminal = 0;
	for (const { terminal, state } of answer.agents.agents) if (terminal !== null) states.set(terminal, state);
	else if (needsAnswer(state)) withoutTerminal += 1;
	return withoutTerminal + [...states.values()].filter(needsAnswer).length;
}
function needsAnswer(state) {
	return state === "blocked" || state === "waiting";
}
/**
* The agents of the workspace that stand at no star and are no single session: who needs the user
* first, then by title.
*/
function unlinkedAgents(inputs) {
	const linked = /* @__PURE__ */ new Set([...atWork(inputs).map((worker) => worker.terminal), ...inputs.sessions.map((session) => session.terminal)]);
	return inputs.agents.filter((agent) => agent.terminal === null || !linked.has(agent.terminal)).sort((a, b) => ATTENTION[a.state] - ATTENTION[b.state] || (a.title ?? "").localeCompare(b.title ?? ""));
}
/** The first agent whose turn cannot place it, with why, so its logo does not sit at a stale star unsaid; null while all can be placed. */
function focusFailure(agents) {
	for (const { title, focusError } of agents) if (focusError !== null) return {
		title,
		cause: focusError
	};
	return null;
}
/** How far a zoomed-out field may lift the signs above a star at most, so they do not swallow their neighbours. */
const MAX_SIGN_LIFT = 2;
/** The share of their own size the signs above a star keep on screen while the field shrinks; less leaves them unreadable, more pushes a badge past the field's edge. */
const SIGN_KEEP = .8;
/**
* The scale of the signs above a star (badge, count, review sign) at the camera's zoom `k`: they
* keep `SIGN_KEEP` of their size on screen while the field shrinks, up to `MAX_SIGN_LIFT`, and
* grow with it once it zooms in.
*/
function signLift(k) {
	return Math.min(MAX_SIGN_LIFT, Math.max(1, SIGN_KEEP / k));
}
/** How far inside the field's edges a badge of the rest view ends. */
const SIGN_EDGE = 8;
/**
* `view`, shifted sideways just enough that every badge in `signs` lies within the field `width`
* wide, as long as the whole field `[minX, maxX]` stays in sight; unchanged where it already does
* or where the badges cannot fit both edges at once.
*/
function clearSigns(view, signs, field) {
	if (signs.length === 0) return view;
	const lift = signLift(view.k);
	const left = Math.min(...signs.map((s) => (s.x - s.half * lift) * view.k + view.x));
	const right = Math.max(...signs.map((s) => (s.x + s.half * lift) * view.k + view.x));
	if (right - left > field.width - 16) return view;
	const overhang = left < SIGN_EDGE ? SIGN_EDGE - left : Math.min(0, field.width - SIGN_EDGE - right);
	const room = Math.max(0, overhang > 0 ? field.width - (field.maxX * view.k + view.x) : field.minX * view.k + view.x);
	const dx = overhang > 0 ? Math.min(overhang, room) : Math.max(overhang, -room);
	return dx === 0 ? view : {
		...view,
		x: view.x + dx
	};
}
/**
* The list "Agents" stands 16 px above the field's bottom edge; a star of the lowest row keeps
* its label below it (about 24 px) and a gap of 8 px above the list. In CSS pixels.
*/
const LIST_CLEARANCE = 48;
/**
* How much of the field's bottom its rest view leaves to the list "Agents", `list` px high, so no
* star hides under it: what the list reaches beyond the padding `pad`, at most a third of the
* field's height `field`.
*/
function agentsRoom(list, field, pad) {
	return Math.min(Math.max(0, list + LIST_CLEARANCE - pad), field / 3);
}
const PEEK_EVERY_MS = 2e3;
/** How close to the end a scrolled peek still counts as following it, in CSS pixels. */
const PEEK_SLACK = 8;
/** Whether the peek scrolled as `scroll` says stands at its end, so new lines keep it there. */
function followsEnd(scroll) {
	return scroll.height - scroll.top - scroll.client <= PEEK_SLACK;
}
// src/host/plugin-ui/paced.ts
/**
* Runs `task` one at a time and rests `restMs` after each run; calls while it runs or rests end in
* one more run.
*/
function paced(task, restMs, seen) {
	let busy = false;
	let wanted = false;
	async function drain(unseen) {
		busy = true;
		try {
			do {
				if (!unseen) await seen();
				unseen = false;
				wanted = false;
				await task();
				await rest(restMs);
			} while (wanted);
		} finally {
			busy = false;
		}
	}
	const run = (unseen) => {
		wanted = true;
		if (!busy) drain(unseen);
	};
	return {
		now: () => run(true),
		ask: () => run(false)
	};
}
function rest(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
// src/host/plugin-ui/redraw.ts
/**
* Wraps a view's `draw` so that it runs only for a state other than the one it drew last. A new
* DOM for the same state restarts every animation and drops hover, focus and scroll; during a run,
* polls bring the same state every few seconds, and the view would flicker. A `draw` that throws
* leaves its state undrawn, so the next call tries again.
*/
function redrawOnChange(draw) {
	let drawn = null;
	return (state) => {
		const next = JSON.stringify(state);
		if (next === drawn) return;
		draw();
		drawn = next;
	};
}
// src/host/plugin-ui/setting-fault.ts
function settingFaultText(fault, texts) {
	const t = texts.requirements.settingFault;
	switch (fault.fault) {
		case "prompt-empty": return t.promptEmpty(fault.setting);
		case "prompt-without-text": return t.promptWithoutText(fault.setting);
		case "not-text": return t.notText(fault.setting);
		case "unknown-agent": return t.unknownAgent(fault.setting, fault.value, fault.known);
		case "effort-without-model": return t.effortWithoutModel(fault.effort, fault.model);
	}
}
// src/host/plugin-ui/workspace-message.ts
/** What went wrong and the next step, in the editor's language. */
function workspaceMessage(problem) {
	switch (problem.problem) {
		case "none-focused": return {
			cause: texts.noFocusedWorkspace,
			next: texts.noFocusedWorkspaceNext
		};
		case "ambiguous": return {
			cause: texts.ambiguousWorkspace(problem.count, problem.name, problem.branch),
			next: texts.ambiguousWorkspaceNext(editorMarker)
		};
		case "not-listed": return {
			cause: texts.unlistedWorkspace(problem.path),
			next: texts.unlistedWorkspaceNext
		};
	}
}
// src/host/plugin-ui/settings/skill-consent.ts
const t$4 = texts.skillFiles;
const SKILL_CONSENT_CSS = `
.skill-consent{box-sizing:border-box;width:min(560px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;border:1px solid var(--oxo-border);border-radius:8px;background:var(--oxo-card);color:var(--oxo-foreground);padding:16px;overflow-wrap:anywhere}
.skill-consent::backdrop{background:var(--oxo-background);opacity:.65}
.skill-consent h2{margin:0}
.skill-paths{list-style:none;padding:0;max-height:45vh;overflow:auto}
.skill-paths li{border-block-end:1px solid var(--oxo-border);padding:6px 0}
.skill-paths p{margin:4px 0}
.skill-paths label{display:flex;align-items:center;gap:6px;min-height:24px}
.skill-path-kind{color:var(--oxo-muted-foreground);margin-inline-end:8px}
.skill-consent-actions{display:flex;gap:8px;flex-wrap:wrap}
.skill-consent button:focus-visible,.skill-consent input:focus-visible{outline:2px solid var(--oxo-ring)}
`;
/** A repeated preview means the files changed while the first preview was open. */
async function withSkillConsent(request) {
	let answer = await request();
	while (answer.kind === "skills-consent" || answer.kind === "skills-conflict") {
		const choice = await askSkillConsent(answer);
		if (choice === null) return { kind: "cancelled" };
		answer = await request(choice);
	}
	return answer;
}
function askSkillConsent(preview) {
	return new Promise((resolve) => {
		const opener = document.activeElement;
		const dialog = document.createElement("dialog");
		dialog.className = "skill-consent";
		const title = el("h2", "", preview.kind === "skills-conflict" ? t$4.conflictTitle : t$4[`${preview.action}Title`]);
		title.id = "skill-consent-title";
		dialog.setAttribute("aria-labelledby", title.id);
		let choice = null;
		dialog.addEventListener("close", () => {
			dialog.remove();
			if (opener instanceof HTMLElement) opener.focus();
			resolve(choice);
		}, { once: true });
		const close = button("a-btn sm", () => dialog.close(), preview.kind === "skills-conflict" ? t$4.close : t$4.cancel);
		close.autofocus = true;
		dialog.append(title);
		if (preview.kind === "skills-conflict") dialog.append(el("p", "", el("code", "", preview.path)), el("p", "", t$4.conflictNote), close);
		else {
			const decisions = /* @__PURE__ */ new Map();
			const confirm = (skip) => {
				choice = {
					plan: preview.plan,
					overwrite: [...decisions].filter(([, input]) => input.checked).map(([path]) => path),
					skip
				};
				dialog.close();
			};
			const actions = el("div", "skill-consent-actions", button("t-button t-button-main", () => confirm(false), preview.action === "remove" ? t$4.removeConfirm : t$4[`${preview.action}Start`]), ...preview.canSkip ? [button("a-btn sm", () => confirm(true), t$4.skipUpdate)] : [], close);
			dialog.append(el("p", "", t$4[`${preview.action}Note`]), el("ul", "skill-paths", ...preview.files.map((file) => pathRow(file, decisions))), actions);
		}
		document.body.append(dialog);
		dialog.showModal();
	});
}
function pathRow({ path, kind, edited, worktree }, decisions) {
	const row = el("li", "", el("span", "skill-path-kind", t$4[kind]), ...worktree ? [el("span", "skill-path-kind", t$4.worktree)] : [], el("code", "", path));
	if (edited) {
		const checkbox = document.createElement("input");
		checkbox.type = "checkbox";
		decisions.set(path, checkbox);
		row.append(el("p", "a-hint", t$4.edited), el("label", "", checkbox, kind === "deleted" ? t$4.deleteEdited : t$4.overwrite));
	}
	return row;
}
// src/host/plugin-ui/settings/operator.ts
const s$2 = texts.settings;
const LAUNCH_TIMEOUT_MS$1 = 12e4;
/** Starts an operator skill and returns the reason if it could not start. */
async function launchOperator(project, target) {
	try {
		const answer = await withSkillConsent(async (skillConfirmation) => await transport.request(projectSettingsRequests.launch, {
			...project,
			target,
			...skillConfirmation === void 0 ? {} : { skillConfirmation }
		}, { timeoutMs: LAUNCH_TIMEOUT_MS$1 }));
		return answer.kind === "cancelled" ? false : launchFailure(answer);
	} catch (error) {
		return `${messageOf(error)} ${s$2.launchNext}`;
	}
}
/** One pending launch per page, with its feedback kept across settings refreshes. */
function operatorActions(root, project) {
	const status = el("div", "a-note");
	status.setAttribute("role", "status");
	const failure = el("div", "t-inline-error");
	failure.setAttribute("role", "alert");
	failure.hidden = true;
	const feedback = el("div", "", status, failure);
	feedback.hidden = true;
	let starting = false;
	function showFailure(cause) {
		status.textContent = "";
		failure.replaceChildren(el("strong", "", s$2.launchFailed), el("span", "", cause));
		failure.hidden = false;
	}
	async function launch(target) {
		if (starting) return;
		setStarting(true);
		feedback.hidden = false;
		failure.hidden = true;
		status.textContent = s$2.starting;
		try {
			const cause = await launchOperator(project, target);
			if (cause === null) status.textContent = s$2.started;
			else if (cause === false) feedback.hidden = true;
			else showFailure(cause);
		} finally {
			setStarting(false);
		}
	}
	function setStarting(value) {
		starting = value;
		for (const control of root.querySelectorAll("[data-operator]")) control.disabled = value;
	}
	function action(target, text, label = text) {
		const node = button("a-btn sm", () => void launch(target), text);
		node.dataset.operator = "";
		node.disabled = starting;
		node.setAttribute("aria-label", label);
		if (label !== text) node.title = label;
		return node;
	}
	return {
		action,
		launch,
		feedback
	};
}
function launchFailure(answer) {
	switch (answer.kind) {
		case "launched": return null;
		case "error": return `${answer.cause} ${s$2.launchNext}`;
		case "setting": return settingFaultText(answer.fault, texts);
		case "stage-unavailable": return s$2.stageUnavailable(answer.stage);
		case "type-yourself": return s$2.typeYourself(answer.command);
		case "no-workspace": {
			const { cause, next } = workspaceMessage(answer.problem);
			return `${cause} ${next}`;
		}
	}
}
// src/host/plugin-ui/sight.ts
/**
* Resolves once the editor is on screen: the host keeps the editors of other projects mounted but
* hidden, and a hidden frame gets no animation frame.
*/
function seen() {
	return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
// src/host/plugin-ui/companion/model.ts
function watchableSessions(agents) {
	return agents.flatMap(({ terminal, title, agent }) => terminal === null ? [] : [{
		terminal,
		title,
		agent
	}]);
}
/** The session chosen before while it still runs, else the only one, else none. */
function chosenSession(sessions, before) {
	const kept = sessions.find(({ terminal }) => terminal === before);
	if (kept !== void 0) return kept;
	const [only, ...others] = sessions;
	return only !== void 0 && others.length === 0 ? only : null;
}
// src/host/plugin-ui/companion/page.ts
const t$3 = texts.companion;
/** How long the page rests after an answer; agents report their states far more often. */
const READ_REST_MS = 2e3;
const LAUNCH_TIMEOUT_MS = 12e4;
const faultText = ({ cause, next }) => `${cause} ${next}`;
function mountCompanion(root, project) {
	let sessions = { kind: "loading" };
	let choice = null;
	let starting = false;
	let closed = false;
	const list = el("div", "");
	const start = button("t-button t-button-main companion-start", () => void launch(), t$3.start);
	const outcome = startOutcome();
	const empty = emptyState(project);
	root.append(el("div", "a-page companion-page", el("article", "companion-article", element("h1", "", t$3.title), element("p", "", t$3.intro), element("p", "t-muted", t$3.consent), list, start, outcome.view)));
	const redraw = redrawOnChange(drawSessions);
	function draw() {
		redraw({
			sessions,
			choice,
			starting
		});
		start.hidden = sessions.kind !== "sessions" || sessions.sessions.length === 0;
		start.disabled = chosen() === null;
		start.setAttribute("aria-disabled", String(starting));
	}
	function drawSessions() {
		const focused = document.activeElement;
		const terminal = focused instanceof HTMLInputElement && list.contains(focused) ? focused.value : null;
		switch (sessions.kind) {
			case "loading":
				list.replaceChildren(loadingNote(t$3.loading));
				return;
			case "error":
				list.replaceChildren(errorState(sessions, reads.now));
				return;
			case "sessions": {
				if (sessions.sessions.length === 0) {
					list.replaceChildren(empty);
					return;
				}
				const options = sessions.sessions.map((session) => sessionOption(session, session.terminal === choice, choose));
				const group = el("fieldset", "companion-sessions", element("legend", "", t$3.question), element("p", "t-muted", t$3.onlyHere), ...options.map(({ view }) => view));
				group.disabled = starting;
				list.replaceChildren(group);
				options.find(({ input }) => input.value === terminal)?.input.focus();
			}
		}
	}
	function choose(terminal) {
		choice = terminal;
		outcome.clear();
		draw();
	}
	function chosen() {
		return sessions.kind === "sessions" ? chosenSession(sessions.sessions, choice) : null;
	}
	const reads = paced(async () => {
		if (closed) return;
		const answer = await readSessions(project);
		if (closed) return;
		sessions = answer;
		if (answer.kind === "sessions") choice = chosen()?.terminal ?? null;
		draw();
	}, READ_REST_MS, seen);
	async function launch() {
		const session = chosen();
		if (starting || session === null) return;
		starting = true;
		outcome.showStarting();
		draw();
		showOutcome();
		const answer = await startCompanion(project, session.terminal);
		starting = false;
		if (closed) return;
		if (answer.kind === "launched") outcome.showStarted((answer.beside ? t$3.startedBeside : t$3.startedInTab)(titleOf(session)));
		else {
			outcome.showFault(answer.text);
			reads.ask();
		}
		draw();
		showOutcome();
	}
	/** On a narrow page the outcome may stand below the fold. */
	function showOutcome() {
		outcome.view.scrollIntoView({ block: "nearest" });
	}
	const heard = transport.on(events.agentStateChanged, () => {
		if (!root.hidden) reads.ask();
	});
	draw();
	return {
		enter: () => reads.now(),
		close() {
			closed = true;
			heard.dispose();
		}
	};
}
async function readSessions(project) {
	let answer;
	try {
		answer = await transport.request(requests.workLive, project);
	} catch {
		return {
			kind: "error",
			...requestFault(t$3.readNext)
		};
	}
	const live = readLiveWork(answer);
	if (live === null) return {
		kind: "error",
		cause: texts.map.unknownAnswer(requests.workLive),
		next: t$3.readNext
	};
	if (live.kind === "no-workspace") return {
		kind: "error",
		...workspaceMessage(live.problem)
	};
	return live.agents.kind === "error" ? {
		kind: "error",
		cause: live.agents.cause,
		next: t$3.readNext
	} : {
		kind: "sessions",
		sessions: watchableSessions(live.agents.agents)
	};
}
async function startCompanion(project, session) {
	let answer;
	try {
		answer = await transport.request(companionRequests.launch, {
			...project,
			session
		}, { timeoutMs: LAUNCH_TIMEOUT_MS });
	} catch {
		return {
			kind: "fault",
			text: faultText(requestFault(t$3.launchNext))
		};
	}
	switch (answer.kind) {
		case "launched": return answer;
		case "session-ended": return {
			kind: "fault",
			text: faultText({
				cause: t$3.sessionEnded,
				next: t$3.sessionEndedNext
			})
		};
		case "setting": return {
			kind: "fault",
			text: settingFaultText(answer.fault, texts)
		};
		case "error": return {
			kind: "fault",
			text: faultText({
				cause: answer.cause,
				next: t$3.launchNext
			})
		};
		case "no-workspace": return {
			kind: "fault",
			text: faultText(workspaceMessage(answer.problem))
		};
	}
}
/** The host tells the view only that a request failed; its log names the cause. */
function requestFault(next) {
	return {
		cause: t$3.requestFailed,
		next
	};
}
const titleOf = ({ title }) => title ?? texts.map.agents.untitled;
function sessionOption(session, checked, choose) {
	const input = element("input", "");
	input.type = "radio";
	input.name = "companion-session";
	input.value = session.terminal;
	input.checked = checked;
	input.addEventListener("change", () => choose(session.terminal));
	const agent = session.agent === null ? texts.unknownAgent : texts.agentName(session.agent);
	return {
		view: el("label", "companion-session", input, agentLogo(session.agent, 20), el("span", "companion-session-name", element("b", "", titleOf(session)), element("span", "t-muted", agent))),
		input
	};
}
function errorState(fault, readAgain) {
	const alert = el("div", "t-inline-error", element("strong", "", t$3.readFailed), element("span", "", faultText(fault)));
	alert.setAttribute("role", "alert");
	return el("div", "companion-state", alert, button("t-button", readAgain, t$3.readAgain));
}
function emptyState(project) {
	const view = el("div", "companion-state", element("h2", "t-title", t$3.emptyTitle), element("p", "t-text t-muted", t$3.emptyText));
	const operator = operatorActions(view, project);
	const start = operator.action("operator", t$3.startOperator);
	start.className = "t-button t-button-main";
	view.append(start, operator.feedback);
	return view;
}
/** How the last start went; it stays while the list of sessions redraws. */
function startOutcome() {
	const status = element("p", "");
	status.setAttribute("role", "status");
	const failure = element("div", "t-inline-error");
	failure.setAttribute("role", "alert");
	failure.hidden = true;
	const clear = () => {
		status.replaceChildren();
		failure.replaceChildren();
		failure.hidden = true;
	};
	return {
		view: el("div", "", status, failure),
		clear,
		showStarting() {
			clear();
			status.replaceChildren(el("span", "a-note", el("span", "a-spin"), t$3.starting));
		},
		showStarted(text) {
			clear();
			status.replaceChildren(text);
		},
		showFault(text) {
			clear();
			failure.replaceChildren(element("strong", "", t$3.launchFailed), element("span", "", text));
			failure.hidden = false;
		}
	};
}
// src/logic/work.contract/index.ts
/** Effective blockers declared on the item itself. */
function directBlockersOf({ blockedBy, blocked }) {
	return blocked.filter((id) => blockedBy.includes(id));
}
/** The page the editor starts on: the map needs `MAP_MIN_WIDTH`, below it the list. */
function startPage(page, width) {
	return page === "map" && width < 640 ? "list" : page;
}
/** A field the work items cannot draw; the map shows the problem in the user's language. */
var MapDataError = class extends Error {
	problem;
	constructor(problem) {
		super(problem.kind === "unknownBlocker" ? `${problem.item} names ${problem.blocker}` : problem.level);
		this.problem = problem;
	}
};
/** `value`, which the model's own bookkeeping guarantees for `key`; throws naming it when it is missing. */
function known(value, key) {
	if (value === void 0) throw new Error(`map: nothing kept for ${key}; a bug in src/host/plugin-ui/map/model.ts, report it`);
	return value;
}
/** The entry `i` of `list`, which the caller's loop keeps in range. */
const at = (list, i) => known(list[i], `index ${i}`);
/** The types the map shows as stars of a level. Todos can appear as guests. */
const MAP_TYPES = [
	"epic",
	"feature",
	"story",
	"bug"
];
const onMap = (item) => MAP_TYPES.includes(item.type);
/** The ids of every item that is a star on one of the map's levels. */
const starIdsOf = (items) => items.filter(onMap).map((item) => item.id);
/** The id of the goal star in `Field.edges`. */
const GOAL = "@goal";
const isWontfix = (item) => item.disposition === "wontfix";
const isUnit$2 = (item) => item.type === "story" || item.type === "bug";
/** A star that waits for its review: a story or bug that is not dropped. */
const awaitsReviewOnMap = (item) => isUnit$2(item) && item.awaitsReview === true && !isWontfix(item);
/** The stories and bugs at or below each id, wontfix ones included. */
function unitsBelow(nodes) {
	const byId = new Map(nodes.map((node) => [node.id, node]));
	const below = /* @__PURE__ */ new Map();
	for (const unit of nodes.filter(isUnit$2)) {
		const seen = /* @__PURE__ */ new Set();
		let current = unit;
		while (current !== void 0 && !seen.has(current.id)) {
			seen.add(current.id);
			below.set(current.id, [...below.get(current.id) ?? [], unit]);
			current = current.parent === null ? void 0 : byId.get(current.parent);
		}
	}
	return below;
}
/**
* Wontfix, or delivered (docs/domain-model.md, "Derived dimensions"): an epic or feature once
* every story and bug `below` it is delivered or wontfix. A container without any stays open, as
* it keeps blocking.
*/
function isClosed(item, below) {
	if (isWontfix(item)) return true;
	return below.get(item.id)?.every((unit) => isWontfix(unit) || unit.delivered === true) === true;
}
/** A disposition that holds the item for the user: no run starts for it, so not free. */
const isHeld = (item) => item.disposition === "needs-triage" || item.disposition === "needs-info";
/** Builds the field of `level` (null: the project). Older workers list open todos separately. */
function buildField(items, level, project, todos = []) {
	const nodes = items.filter(onMap);
	const byId = new Map(items.map((item) => [item.id, item]));
	const todosById = new Map(todos.map((todo) => [todo.id, todo]));
	const children = Map.groupBy(nodes, (node) => node.parent);
	const levelItem = level === null ? null : byId.get(level) ?? null;
	if (level !== null && levelItem === null) throw new MapDataError({
		kind: "missingLevel",
		level
	});
	if (levelItem !== null && levelItem.type !== "epic" && levelItem.type !== "feature") throw new MapDataError({
		kind: "invalidLevel",
		level: levelItem.id,
		type: levelItem.type
	});
	/** The star of the field that holds `id`, null when `id` lies outside the level. */
	const lift = (id) => {
		let current = byId.get(id);
		const seen = /* @__PURE__ */ new Set();
		while (current !== void 0 && onMap(current) && !seen.has(current.id)) {
			if (current.parent === level) return current.id;
			seen.add(current.id);
			current = current.parent === null ? void 0 : byId.get(current.parent);
		}
		return null;
	};
	const starItems = children.get(level) ?? [];
	const guests = /* @__PURE__ */ new Map();
	const edges = [];
	const keys = /* @__PURE__ */ new Set();
	const addEdge = (from, to) => {
		const key = `${from}\n${to}`;
		if (keys.has(key)) return;
		keys.add(key);
		edges.push({
			from,
			to
		});
	};
	const below = unitsBelow(nodes);
	const closed = (item) => isClosed(item, below);
	const closedIds = new Set(starItems.filter(closed).map((item) => item.id));
	const blockerOf = (id, by) => {
		const blocker = byId.get(id) ?? todosById.get(id);
		if (blocker === void 0) throw new MapDataError({
			kind: "unknownBlocker",
			item: by,
			blocker: id
		});
		return blocker;
	};
	const blockerStar = (blocker) => {
		const { id } = blocker;
		const from = lift(id);
		if (from !== null) return from;
		guests.set(id, blocker);
		return id;
	};
	for (const node of nodes) {
		const dependent = lift(node.id);
		if (dependent === null || closedIds.has(dependent)) continue;
		const drawLanes = !closed(node);
		for (const id of directBlockersOf(node)) {
			const blocker = blockerOf(id, node.id);
			if (!drawLanes) continue;
			const from = blockerStar(blocker);
			if (from !== dependent) addEdge(from, dependent);
		}
	}
	const starIds = new Set(starItems.map((item) => item.id));
	if (levelItem !== null) {
		const roots = starItems.filter((item) => !closedIds.has(item.id) && !edges.some((e) => e.to === item.id && starIds.has(e.from)));
		for (const id of levelItem.blocked) {
			const from = blockerStar(blockerOf(id, levelItem.id));
			for (const root of roots) if (from !== root.id) addEdge(from, root.id);
		}
	}
	const between = edges.filter((e) => starIds.has(e.from));
	for (const item of starItems) if (!between.some((e) => e.from === item.id)) addEdge(item.id, GOAL);
	const rank = ranks(starItems.map((item) => item.id), between);
	/** An epic's second ring: every story and bug below it, wontfix ones left out. */
	const unitRing = (id, state) => ringOf(below.get(id) ?? [], state);
	/** A guest has no lane into it, so its state follows from its entry alone. */
	const stateOf = (item) => {
		if (closedIds.has(item.id)) return "closed";
		if (item.blocked.length > 0 || isHeld(item)) return "blocked";
		return edges.some((e) => e.to === item.id && !closedIds.has(e.from)) ? "blocked" : "free";
	};
	const ringOf = (list, state) => {
		const kept = list.filter((item) => !isWontfix(item));
		return {
			state,
			done: kept.filter(closed).length,
			total: kept.length
		};
	};
	const rankOf = (id) => {
		const value = rank.get(id);
		if (value === void 0) throw new Error(`map: no rank for ${id}; a bug in ranks() of src/host/plugin-ui/map/model.ts, report it`);
		return value;
	};
	const stars = starItems.map((item) => {
		const state = stateOf(item);
		const kids = children.get(item.id) ?? [];
		const door = (item.type === "epic" || item.type === "feature") && kids.length > 0;
		return {
			id: item.id,
			title: item.title,
			type: item.type,
			state,
			guest: false,
			bug: item.type === "bug" && state !== "closed",
			review: awaitsReviewOnMap(item),
			delivery: item.delivery,
			rank: rankOf(item.id),
			ring: door ? ringOf(kids, state) : null,
			outer: door && item.type === "epic" ? unitRing(item.id, state) : null,
			progress: item.delivery === null ? null : {
				done: item.progress.criteria.ticked,
				total: item.progress.criteria.total
			}
		};
	});
	for (const guest of guests.values()) {
		const item = "type" in guest ? guest : void 0;
		const targets = edges.filter((e) => e.from === guest.id).map((e) => rankOf(e.to));
		stars.push({
			id: guest.id,
			title: guest.title,
			type: item?.type ?? "todo",
			state: item === void 0 ? "free" : stateOf(item),
			guest: true,
			bug: item?.type === "bug",
			review: item !== void 0 && awaitsReviewOnMap(item),
			delivery: item === void 0 ? "open" : item.delivery,
			rank: targets.length === 0 ? 0 : Math.max(0, Math.min(...targets) - 1),
			ring: null,
			outer: null,
			progress: null
		});
	}
	const wontfix = new Set(starItems.filter(isWontfix).map((item) => item.id));
	const waypoints = stars.filter((s) => !s.guest && !wontfix.has(s.id));
	return {
		level,
		kind: levelItem === null ? "project" : levelItem.type,
		title: levelItem === null ? project : levelItem.title,
		stars,
		edges,
		done: waypoints.filter((s) => s.state === "closed").length,
		total: waypoints.length,
		next: waypoints.filter((s) => s.state === "free").length,
		reached: stars.filter((s) => !s.guest).every((s) => s.state === "closed")
	};
}
/** The level that stands in `items`: a vanished epic or feature gives way to its nearest ancestor, else the project. */
function standingLevel(items, level) {
	let at = level;
	while (at !== null) {
		const id = at;
		const found = items.find((item) => item.id === id);
		if (found !== void 0 && (found.type === "epic" || found.type === "feature")) return at;
		const cut = at.lastIndexOf("/");
		at = cut < 0 ? null : at.slice(0, cut);
	}
	return null;
}
/** The levels from the project down to `of`, the project as null; a level missing from `items` throws. */
function levelChain(items, of) {
	const out = [];
	let current = of;
	while (current !== null) {
		out.unshift(current);
		const item = items.find((i) => i.id === current);
		if (item === void 0) throw new Error(`map: level ${current} is missing from the items draw() kept; a bug in levelChain() of src/host/plugin-ui/map/model.ts, report it`);
		current = item.parent;
	}
	return [null, ...out];
}
/** The child of `ancestor` on the way down to `id`; null when `id` does not lie below it. */
function childOn(items, ancestor, id) {
	const itemOf = (of) => items.find((i) => i.id === of);
	let current = itemOf(id);
	while (current !== void 0) {
		if (current.parent === ancestor) return current.id;
		current = current.parent === null ? void 0 : itemOf(current.parent);
	}
	return null;
}
/**
* The stories and bugs below `level`, in the order of `items`, when `level` is a cut feature;
* null for every other level, which offers no run of its own.
*/
function cutFeatureWork(items, level) {
	if (level === null) return null;
	const feature = items.find((item) => item.id === level);
	if (feature?.type !== "feature" || feature.maturity !== "cut") return null;
	return items.filter((item) => (item.type === "story" || item.type === "bug") && childOn(items, level, item.id) !== null).map((item) => item.id);
}
/**
* The panel's lists of `field`: its free stars as "Up next", its blocked ones as "Waiting"
* with the open blockers whose lanes reach them. Guests stay out of both lists.
*/
function fieldLists(field) {
	const byId = new Map(field.stars.map((s) => [s.id, s]));
	const own = field.stars.filter((s) => !s.guest);
	const waitsFor = (id) => field.edges.filter((e) => e.to === id && known(byId.get(e.from), e.from).state !== "closed").map((e) => {
		const from = known(byId.get(e.from), e.from);
		return from.guest ? from.id : from.title;
	});
	return {
		level: field.level,
		title: field.title,
		next: own.filter((s) => s.state === "free").map(({ id, title }) => ({
			id,
			title
		})),
		waiting: own.filter((s) => s.state === "blocked").map(({ id, title }) => ({
			id,
			title,
			waitsFor: waitsFor(id)
		}))
	};
}
/** The longest path from the roots to each star; stars of a cycle stay on rank 0. */
function ranks(ids, edges) {
	const succ = (id) => edges.filter((e) => e.from === id).map((e) => e.to);
	const reaches = (from, target) => {
		const seen = /* @__PURE__ */ new Set();
		const stack = succ(from);
		while (stack.length > 0) {
			const id = known(stack.pop(), "the stack top");
			if (id === target) return true;
			if (seen.has(id)) continue;
			seen.add(id);
			stack.push(...succ(id));
		}
		return false;
	};
	const cyclic = new Set(ids.filter((id) => reaches(id, id)));
	const rank = /* @__PURE__ */ new Map();
	const rankOf = (id) => {
		const known = rank.get(id);
		if (known !== void 0) return known;
		const value = cyclic.has(id) ? 0 : Math.max(0, ...edges.filter((e) => e.to === id).map((e) => rankOf(e.from) + 1));
		rank.set(id, value);
		return value;
	};
	for (const id of ids) rankOf(id);
	return rank;
}
/**
* The grid of each layout: `band` between two ranks, `spread` between two stars of one band,
* `rowStars` in one row of a band before it wraps, `row` between two rows of a band. The labels
* run along x, so upright the stars of a band lie far apart and horizontal the ranks do.
*/
const GRID = {
	upright: {
		band: 120,
		spread: 170,
		rowStars: 5,
		row: 80
	},
	horizontal: {
		band: 240,
		spread: 84,
		rowStars: 9,
		row: 200
	}
};
/** The room a lane's waypoint takes in a band, where a star takes the grid's `spread`. */
const VIA = {
	upright: 24,
	horizontal: 26
};
/**
* Places in the order of `wanted`, at least half of two neighbours' `sizes` apart, together as
* near their wishes as the order allows (least squares). Taking each wish less the room before
* it turns this into a rising fit, which pooling adjacent violators solves.
*/
function spaced(wanted, sizes) {
	const room = [0];
	for (let i = 1; i < sizes.length; i++) room.push(at(room, i - 1) + (at(sizes, i - 1) + at(sizes, i)) / 2);
	const blocks = [];
	wanted.forEach((wish, i) => {
		let block = {
			count: 1,
			mean: wish - at(room, i)
		};
		for (let prev = blocks.at(-1); prev !== void 0 && prev.mean > block.mean; prev = blocks.at(-1)) {
			blocks.pop();
			const count = prev.count + block.count;
			block = {
				count,
				mean: (prev.mean * prev.count + block.mean * block.count) / count
			};
		}
		blocks.push(block);
	});
	return blocks.flatMap((b) => Array.from({ length: b.count }, () => b.mean)).map((q, i) => q + at(room, i));
}
/** The largest scatter of a star within its band, both ways. */
const JITTER = 24;
const MIN_ZOOM = .4;
/** The shift of an upright lane's arc, alternating by lane index. */
const ARC = 22;
/** The shift of a star within its band, the same for an id in every field: FNV-1a of the id. */
function scatter(id) {
	let hash = 0x811c9dc5;
	for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619) >>> 0;
	const unit = (bits) => bits / 65535 * 2 - 1;
	return {
		along: unit(hash & 65535) * JITTER,
		across: unit(hash >>> 16) * JITTER
	};
}
const DEG = Math.PI / 180;
/**
* The constellation of the closed stars beyond the goal: rings `first` and then `step` apart,
* their stars `gap` apart along the arc, within `half` either side of `centre`, the direction
* away from the lanes. Horizontal it turns up from the right, clear of the goal's label below.
*/
const ORBIT = {
	first: 66,
	step: 30,
	gap: 30,
	upright: {
		centre: -90 * DEG,
		half: 58 * DEG
	},
	horizontal: {
		centre: -34 * DEG,
		half: 54 * DEG
	}
};
/** The places of `ids` around `goal` by `ORBIT`, the first id innermost, and the rings they take. */
function orbit(ids, goal, horizontal) {
	const { centre, half } = horizontal ? ORBIT.horizontal : ORBIT.upright;
	const places = /* @__PURE__ */ new Map();
	const rings = [];
	let next = 0;
	for (let ring = 0; next < ids.length; ring++) {
		const r = ORBIT.first + ring * ORBIT.step;
		const step = ORBIT.gap / r;
		const room = Math.floor(2 * half / step) + 1;
		const here = ids.slice(next, next + room);
		const from = centre - (here.length - 1) / 2 * step;
		here.forEach((id, j) => {
			const angle = from + j * step;
			places.set(id, {
				x: goal.x + r * Math.cos(angle),
				y: goal.y + r * Math.sin(angle)
			});
		});
		rings.push({
			r,
			from,
			to: from + (here.length - 1) * step
		});
		next += here.length;
	}
	return {
		places,
		rings
	};
}
/** The key of a lane in `Layout.via`. */
const laneKey = (edge) => `${edge.from}\n${edge.to}`;
/**
* The world position of every star, of `GOAL` and of the lanes' waypoints. Upright, rank 0 lies at
* the bottom and the goal on top; horizontal, rank 0 left and the goal right. A lane that skips
* bands passes each at a waypoint. A band orders its stars and waypoints by the mean place of
* what leads into them, then by id, and gathers them there as closely as their room allows, so
* lanes flow round the stars instead of through them. A band of more than `rowStars` stars wraps
* into rows `row` apart, each placed the same way. Closed stars take no band: they gather in the
* goal's `orbit`, and the goal follows the last band of the others.
*/
function layout(field, horizontal) {
	const grid = horizontal ? GRID.horizontal : GRID.upright;
	const viaRoom = horizontal ? VIA.horizontal : VIA.upright;
	const placed = field.stars.filter((star) => star.state !== "closed");
	const top = Math.max(-1, ...placed.map((star) => star.rank));
	const rankOf = new Map([...placed.map((s) => [s.id, s.rank]), [GOAL, top + 1]]);
	const lanes = field.edges.filter((e) => rankOf.has(e.from) && rankOf.has(e.to));
	/** Where along its band each lane's last node lies, once its blocker has a place. */
	const tip = /* @__PURE__ */ new Map();
	const along = /* @__PURE__ */ new Map();
	/** The distance of each star from rank 0's band along the rank axis, before the scatter. */
	const across = /* @__PURE__ */ new Map();
	const raw = new Map(lanes.map((e) => [laneKey(e), []]));
	const meanOf = (values) => values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;
	const settle = (id, a, r) => {
		along.set(id, a);
		across.set(id, r);
		for (const lane of lanes) if (lane.from === id) tip.set(laneKey(lane), a);
	};
	let start = 0;
	for (let rank = 0; rank <= top; rank++) {
		const stars = placed.filter((s) => s.rank === rank).map((s) => ({
			id: s.id,
			lane: false,
			wish: meanOf(lanes.filter((e) => e.to === s.id && tip.has(laneKey(e))).map((e) => known(tip.get(laneKey(e)), laneKey(e))))
		}));
		const byWish = (a, b) => a.wish - b.wish || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
		const out = (s) => lanes.filter((e) => e.from === s.id).length;
		stars.sort((a, b) => out(a) - out(b) || byWish(a, b));
		const rows = Array.from({ length: Math.max(1, Math.ceil(stars.length / grid.rowStars)) }, (_, r) => stars.slice(r * grid.rowStars, (r + 1) * grid.rowStars));
		const rowOf = new Map(rows.flatMap((row, r) => row.map((s) => [s.id, r])));
		rows.forEach((row, r) => {
			const across = start + r * grid.row;
			const passes = (e) => {
				const from = known(rankOf.get(e.from), e.from);
				return (from < rank || from === rank && known(rowOf.get(e.from), e.from) < r) && rank < known(rankOf.get(e.to), e.to) && tip.has(laneKey(e));
			};
			const passing = lanes.filter(passes).map((e) => ({
				id: laneKey(e),
				lane: true,
				wish: known(tip.get(laneKey(e)), laneKey(e))
			}));
			const slots = [...row, ...passing].sort(byWish);
			const places = spaced(slots.map((s) => s.wish), slots.map((s) => s.lane ? viaRoom : grid.spread));
			slots.forEach((slot, i) => {
				if (!slot.lane) {
					settle(slot.id, at(places, i), across);
					return;
				}
				known(raw.get(slot.id), slot.id).push({
					along: at(places, i),
					across
				});
				tip.set(slot.id, at(places, i));
			});
		});
		start += grid.band + (rows.length - 1) * grid.row;
	}
	const place = (a, r) => horizontal ? {
		x: r,
		y: a
	} : {
		x: a,
		y: r === 0 ? 0 : -r
	};
	const points = /* @__PURE__ */ new Map();
	for (const star of placed) {
		const { along: da, across: dr } = scatter(star.id);
		points.set(star.id, place(known(along.get(star.id), star.id) + (horizontal ? da / 2 : da), known(across.get(star.id), star.id) + dr));
	}
	const goal = place(0, start);
	points.set(GOAL, goal);
	const constellation = orbit(field.stars.filter((star) => star.state === "closed").map((star) => star.id).sort(), goal, horizontal);
	for (const [id, p] of constellation.places) points.set(id, p);
	return {
		points,
		via: new Map([...raw].map(([key, list]) => [key, list.map((v) => place(v.along, v.across))])),
		orbits: constellation.rings
	};
}
function bounds(points) {
	if (points.length === 0) throw new Error("map: bounds of no point; every field holds the goal, so a caller of bounds() in src/host/plugin-ui/map/map.ts lost it, report it");
	const xs = points.map((p) => p.x);
	const ys = points.map((p) => p.y);
	return {
		minX: Math.min(...xs),
		minY: Math.min(...ys),
		maxX: Math.max(...xs),
		maxY: Math.max(...ys)
	};
}
const clampZoom = (k) => Math.min(6, Math.max(MIN_ZOOM, k));
/** The largest zoom of `fit`: a small field keeps about its natural size instead of filling the tab. */
const FIT_ZOOM = 1.6;
/** The view that shows `box` centred in `width` x `height` with `pad` on each side, zoomed in at most to `FIT_ZOOM`. */
function fitView(box, width, height, pad) {
	const w = box.maxX - box.minX;
	const h = box.maxY - box.minY;
	const k = clampZoom(Math.min(FIT_ZOOM, w === 0 ? 1e400 : (width - 2 * pad) / w, h === 0 ? 1e400 : (height - 2 * pad) / h));
	return {
		x: width / 2 - (box.minX + box.maxX) / 2 * k,
		y: height / 2 - (box.minY + box.maxY) / 2 * k,
		k
	};
}
/** Zooms by `factor` around the screen point (px, py), which keeps its world point. */
function zoomAt(view, factor, px, py) {
	const k = clampZoom(view.k * factor);
	const s = k / view.k;
	return {
		x: px - (px - view.x) * s,
		y: py - (py - view.y) * s,
		k
	};
}
/** The arrow keys that move between stars, each with its direction on screen. */
const STEPS = {
	ArrowRight: {
		x: 1,
		y: 0
	},
	ArrowLeft: {
		x: -1,
		y: 0
	},
	ArrowDown: {
		x: 0,
		y: 1
	},
	ArrowUp: {
		x: 0,
		y: -1
	}
};
/**
* The point of `points` an arrow key moves to from `from`: of those that lie on the key's side,
* the one nearest along the key's axis, each step off the axis counting twice. Null at the edge.
*/
function stepTo(points, from, key) {
	const at = points.get(from);
	if (at === void 0) throw new Error(`map: no star ${from} to step from; a bug in the arrow keys of src/host/plugin-ui/map/map.ts, report it`);
	const dir = STEPS[key];
	let best = null;
	for (const [id, p] of points) {
		const ahead = (p.x - at.x) * dir.x + (p.y - at.y) * dir.y;
		if (id === from || ahead <= 0) continue;
		const score = ahead + 2 * Math.abs((p.x - at.x) * dir.y - (p.y - at.y) * dir.x);
		if (best === null || score < best.score) best = {
			id,
			score
		};
	}
	return best?.id ?? null;
}
/** `view`, shifted just enough that the world point `p` lies `margin` inside `width` x `height`; unchanged where it does. */
function reveal(view, p, width, height, margin) {
	const shift = (at, size) => at < margin ? margin - at : at > size - margin ? size - margin - at : 0;
	const dx = shift(p.x * view.k + view.x, width);
	const dy = shift(p.y * view.k + view.y, height);
	return dx === 0 && dy === 0 ? view : {
		x: view.x + dx,
		y: view.y + dy,
		k: view.k
	};
}
/**
* The width of the field where a star at `cover.y` must lie to stay in sight: left of the panel
* while the star's row runs under it, else the whole `width`, also when what is left of the panel
* cannot hold a star `margin` inside it.
*/
function sightWidth(width, cover, margin) {
	const left = width - cover.width;
	return cover.y > cover.height + margin || left < 2 * margin ? width : left;
}
/** The view that puts the world point `p` in the middle of `width` x `height` at zoom `k`. */
function centreOn(p, width, height, k) {
	const z = clampZoom(k);
	return {
		x: width / 2 - p.x * z,
		y: height / 2 - p.y * z,
		k: z
	};
}
/**
* A cubic from `a` to `b` that leaves and arrives along the rank axis, both control points half way
* along it; a chain of them through waypoints flows on without a kink.
*/
function bend(a, b, horizontal) {
	if (horizontal) {
		const mx = (a.x + b.x) / 2;
		return `C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`;
	}
	const my = (a.y + b.y) / 2;
	return `C${a.x},${my} ${b.x},${my} ${b.x},${b.y}`;
}
/** `M` at the first point of `route` and a `bend` to each further one. */
function chain(route, horizontal) {
	const [first] = route;
	if (first === void 0) throw new Error("map: a lane without points; a caller of lanePath() or goalLanePath() in src/host/plugin-ui/map/map.ts lost its blocker, report it");
	return [`M${first.x},${first.y}`, ...route.slice(1).map((p, i) => bend(at(route, i), p, horizontal))].join(" ");
}
/**
* The lane along `route`: its blocker, its waypoints, its dependent. Horizontal, and through
* waypoints either way, a chain of `bend`s; upright between neighbour bands a quadratic arc, its
* control point shifted ±22 across the lane, alternating by `index`.
*/
function lanePath(route, index, horizontal) {
	if (horizontal || route.length !== 2) return chain(route, horizontal);
	const [a, b] = route;
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const len = Math.hypot(dx, dy) || 1;
	const off = (index % 2 === 1 ? 1 : -1) * ARC;
	const cx = (a.x + b.x) / 2 - dy / len * off;
	const cy = (a.y + b.y) / 2 + dx / len * off;
	return `M${a.x},${a.y} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x},${b.y}`;
}
/** A lane meets the goal this many times as far round its rim as its blocker lies off the axis, at most `PORT_MAX` either way. */
const PORT_SPREAD = 1.6;
const PORT_MAX = 62 * DEG;
/**
* The lane along `route`, its blocker and its waypoints, into the goal at `goal`. From the last of
* them it meets the rim at `GOAL_PORT`, on the side facing that point and spread wider than it
* lies off the axis, and arrives straight at the centre, so the lanes reach the goal like rays
* instead of crowding into one point. That last cubic leaves along the rank axis, to the right
* horizontal and upwards upright, as the `chain` before it does.
*/
function goalLanePath(route, goal, horizontal) {
	const before = chain(route, horizontal);
	const a = at(route, route.length - 1);
	const centre = horizontal ? Math.PI : Math.PI / 2;
	let off = Math.atan2(a.y - goal.y, a.x - goal.x) - centre;
	off = Math.atan2(Math.sin(off), Math.cos(off));
	const angle = centre + Math.max(-PORT_MAX, Math.min(PORT_MAX, off * PORT_SPREAD));
	const out = {
		x: Math.cos(angle),
		y: Math.sin(angle)
	};
	const end = {
		x: goal.x + 30 * out.x,
		y: goal.y + 30 * out.y
	};
	const reach = Math.max(24, (horizontal ? end.x - a.x : a.y - end.y) / 2);
	const c1 = horizontal ? {
		x: a.x + reach,
		y: a.y
	} : {
		x: a.x,
		y: a.y - reach
	};
	const c2 = {
		x: end.x + reach * out.x,
		y: end.y + reach * out.y
	};
	const n = (v) => v.toFixed(1);
	return `${before} C${n(c1.x)},${n(c1.y)} ${n(c2.x)},${n(c2.y)} ${n(end.x)},${n(end.y)}`;
}
/** The labels to draw from `candidates`, in order of rank: one that overlaps a label kept before it stays hidden. */
function pickLabels(candidates) {
	const kept = [];
	const shown = /* @__PURE__ */ new Set();
	for (const { id, box } of candidates) {
		if (kept.some((k) => box.minX < k.maxX && k.minX < box.maxX && box.minY < k.maxY && k.minY < box.maxY)) continue;
		kept.push(box);
		shown.add(id);
	}
	return shown;
}
/** Seconds between two pulses passing one point; every wave repeats with it. */
const pulsePeriod = (pulse) => pulse.gap / pulse.speed;
const wrap = (value, by) => (value % by + by) % by;
/** The second within a period at which a head reaches `p`: the start of its wave. */
function pulseStart(p, horizontal, pulse) {
	return wrap((horizontal ? p.x : -p.y) / pulse.speed, pulsePeriod(pulse));
}
/** A lane is open, dashed and pulsing, while its blocker is not closed. */
function isOpen$1(field, edge) {
	const from = field.stars.find((star) => star.id === edge.from);
	if (from === void 0) throw new Error(`map: lane from ${edge.from} has no star in the field of ${field.level ?? "the project"}; a bug in buildField() of src/host/plugin-ui/map/model.ts, report it`);
	return from.state !== "closed";
}
/** An open lane arrives at the star `id` or at `GOAL`: a waiting star pulses then, the goal sends a wave. */
function arriving(field, id) {
	return field.edges.some((edge) => edge.to === id && isOpen$1(field, edge));
}
/** What the star `id` frees: itself and every star its lanes lead to, the goal included. The node panel dims the rest. */
function unlocks(field, id) {
	const lit = /* @__PURE__ */ new Set();
	const walk = (at) => {
		if (lit.has(at)) return;
		lit.add(at);
		for (const edge of field.edges) if (edge.from === at) walk(edge.to);
	};
	walk(id);
	return lit;
}
// src/host/plugin-ui/editor-navigation.ts
/** A browser on `oxo ui` is no host of agent sessions, so nothing there could stand beside one. */
function offersCompanion(host) {
	return host.kind === "plugin";
}
function initialEditorPage(saved, width, host) {
	const page = saved === null || saved === "companion" && !offersCompanion(host) ? "map" : saved;
	return page === "map" ? startPage(page, width) : page;
}
/** The stored page values also identify Work's views and the Pipelines section. */
function editorLocation(page) {
	switch (page) {
		case "map":
		case "list": return {
			page: "work",
			view: page
		};
		case "runs": return { page: "runs" };
		case "pipelines": return {
			page: "settings",
			section: "pipelines"
		};
		case "settings": return {
			page: "settings",
			section: null
		};
		case "companion": return { page: "companion" };
	}
}
// src/host/plugin-ui/evolution.ts
function problem(answer) {
	if (answer.kind === "error") return `${answer.cause} ${texts.evolution.next}`;
	const { cause, next } = workspaceMessage(answer.problem);
	return `${cause} ${next}`;
}
async function readEvolution(project) {
	try {
		const answer = await transport.request(projectSettingsRequests.evolution, project);
		return answer.kind === "evolution" ? answer : problem(answer);
	} catch (error) {
		return `${messageOf(error)} ${texts.evolution.next}`;
	}
}
function evolutionSummary({ trigger, autonomy }) {
	const t = texts.evolution;
	return `${trigger.kind === "threshold" ? t.threshold(trigger.items) : t[trigger.kind]} · ${t.autonomy(autonomy)}`;
}
async function launchCoach(project) {
	try {
		const answer = await transport.request(projectSettingsRequests.coach, project, { timeoutMs: 12e4 });
		if (answer.kind === "launched") return null;
		return answer.kind === "setting" ? settingFaultText(answer.fault, texts) : problem(answer);
	} catch (error) {
		return `${messageOf(error)} ${texts.evolution.next}`;
	}
}
// src/host/plugin-ui/agents-menu.ts
function agentsMenu(project, companion) {
	const t = texts.evolution;
	const trigger = button("t-agents", () => menu.hidden ? open(0) : close(), texts.shell.agents);
	trigger.setAttribute("aria-haspopup", "menu");
	trigger.setAttribute("aria-expanded", "false");
	const operator = entry(texts.shell.operator, texts.shell.operatorHint, () => startOperator("operator"));
	const watch = entry(texts.companion.title, texts.companion.hint, companion);
	const detail = el("span", "", t.loading);
	detail.setAttribute("aria-live", "polite");
	let action = null;
	let starting = false;
	let operatorStarting = false;
	let revision = 0;
	const coach = entry(t.coach, t.hint, () => action?.());
	coach.append(detail);
	const entries = offersCompanion(transport.identity) ? [
		operator,
		watch,
		coach
	] : [operator, coach];
	const menu = el("div", "t-agent-menu", ...entries);
	menu.hidden = true;
	menu.setAttribute("role", "menu");
	menu.setAttribute("aria-label", texts.shell.agents);
	const view = el("div", "t-agent-picker", trigger, menu);
	const operators = operatorActions(view, project);
	const status = el("div", "");
	status.setAttribute("role", "status");
	const feedback = el("div", "t-head-feedback", operators.feedback, status);
	function entry(name, hint, run) {
		const item = button("t-agent", () => {
			if (item.getAttribute("aria-disabled") === "true") return;
			close();
			trigger.focus();
			run();
		}, el("strong", "", name), el("span", "", hint));
		item.tabIndex = -1;
		item.setAttribute("role", "menuitem");
		return item;
	}
	async function startOperator(target) {
		if (!starting) status.textContent = "";
		setOperatorStarting(true);
		try {
			await operators.launch(target);
		} finally {
			setOperatorStarting(false);
			if (!menu.hidden) refresh();
		}
	}
	function setOperatorStarting(value) {
		operatorStarting = value;
		operator.setAttribute("aria-disabled", String(value));
	}
	async function startCoach() {
		starting = true;
		if (!operatorStarting) operators.feedback.hidden = true;
		status.textContent = t.starting;
		const cause = await launchCoach(project);
		status.textContent = cause === null ? t.started : `${t.failed} ${cause}`;
		starting = false;
		if (!menu.hidden) refresh();
	}
	function showCoach(message, run) {
		detail.textContent = message;
		action = run;
		coach.setAttribute("aria-disabled", String(run === null));
	}
	async function refresh() {
		const current = ++revision;
		if (starting) return showCoach(t.starting, null);
		showCoach(t.loading, null);
		const state = await readEvolution(project);
		if (current !== revision) return;
		if (typeof state === "string") showCoach(state, null);
		else if (state.trigger.kind === "off") showCoach(t.setup, operatorStarting ? null : () => void startOperator("setup"));
		else if (state.waiting !== null) showCoach(t.pending(state.waiting), null);
		else showCoach("", () => void startCoach());
	}
	function open(index) {
		menu.hidden = false;
		trigger.setAttribute("aria-expanded", "true");
		refresh();
		entries[index]?.focus();
	}
	function close() {
		revision++;
		menu.hidden = true;
		trigger.setAttribute("aria-expanded", "false");
	}
	trigger.addEventListener("keydown", (event) => {
		if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
		event.preventDefault();
		open(event.key === "ArrowDown" ? 0 : entries.length - 1);
	});
	menu.addEventListener("keydown", (event) => {
		if (event.key === "Tab") {
			close();
			trigger.focus();
			return;
		}
		const index = entries.indexOf(event.target);
		const count = entries.length;
		const next = {
			ArrowDown: (index + 1) % count,
			ArrowUp: (index + count - 1) % count,
			Home: 0,
			End: count - 1
		}[event.key];
		if (next !== void 0) {
			event.preventDefault();
			entries[next]?.focus();
		} else if (event.key === "Escape") {
			event.preventDefault();
			event.stopPropagation();
			close();
			trigger.focus();
		}
	});
	view.addEventListener("focusout", (event) => {
		if (!view.contains(event.relatedTarget)) close();
	});
	return {
		view,
		trigger,
		feedback,
		close
	};
}
// src/host/plugin-ui/map/caption.ts
/** The delivery a star carries a mark for, or null for a star without delivery or still `open`. */
function markedDelivery(star) {
	return star.delivery === null || star.delivery === "open" ? null : star.delivery;
}
/** Titles longer than this end in `texts.map.cut`. */
const TITLE_MAX = 34;
function shorten(text, words) {
	return text.length > TITLE_MAX ? `${text.slice(0, 33)}${words.map.cut}` : text;
}
function starCaption(star, words) {
	const marked = markedDelivery(star);
	const facts = [
		...marked === null ? [] : [words.map.deliveries[marked]],
		...star.state === "blocked" ? [words.map.node.states.blocked] : [],
		...star.ring === null ? [] : [words.map.ring(star.ring.done, star.ring.total)]
	];
	return {
		label: star.guest ? star.id : shorten(star.title, words),
		facts,
		detail: star.guest ? facts : [star.id, ...facts]
	};
}
// src/host/plugin-ui/map/easing.ts
/** The CSS name of `curve`, as a transition or animation takes it. */
const cssEasing = (curve) => `cubic-bezier(${curve.join(",")})`;
/**
* How a star glides: `ms` long on the CSS `easing`; the layers behind the stars (lanes, waves,
* pulse) stay hidden for the first `hidden` share of the eased way and fade in after.
*/
const GLIDE = {
	ms: 900,
	easing: cssEasing([
		.3,
		.8,
		.2,
		1
	]),
	hidden: .4
};
/** A star glides only when it moved farther than this, in world px. */
const MOVED_PX = .5;
/** The ids of `after` whose point lies farther than `MOVED_PX` from their point in `before`. */
function movedIds(before, after) {
	return [...after].filter(([id, p]) => {
		const was = before.get(id);
		return was !== void 0 && Math.hypot(was.x - p.x, was.y - p.y) > MOVED_PX;
	}).map(([id]) => id);
}
/** The camera's ride when the level changes or it follows a star: `ms` long on the CSS `easing`. */
const RIDE = {
	ms: 320,
	easing: cssEasing([
		.2,
		.7,
		.25,
		1
	])
};
/** A wave starts at `opacity` and grows to `scale` times its radius, fading out by `end` of a period. */
const WAVE = {
	opacity: .6,
	scale: 2.2,
	end: .45
};
/** A glint grows to `scale` in the accent by `peak` of a period and is back by `end`. */
const GLINT = {
	scale: 1.8,
	peak: .06,
	end: .36
};
/** The field px over which a pulse's head fades in at its front. */
const PULSE_FRONT = 18;
/** How long the front of a pulse fades: `PULSE_FRONT`, at most half the pulse. */
const pulseFront = (pulse) => Math.min(PULSE_FRONT, pulse.length / 2);
// src/host/plugin-ui/map/svg.ts
/** The gold of the goal, the map's one colour of its own. */
const GOLD_HI = "#f6d58a";
const GOLD_LO = "#c99a3a";
/** Labels of the field take about this many field pixels per character, at 12 px and at a guest's 10 px. */
const CHAR_PX = 6.8;
const GUEST_CHAR_PX = 6.1;
/** A badge's 11 px semibold text takes about this many field pixels per character. */
const BADGE_CHAR_PX = 6.3;
const SVG_NS$1 = "http://www.w3.org/2000/svg";
function svg(tag, attrs, ...children) {
	const node = document.createElementNS(SVG_NS$1, tag);
	for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
	node.append(...children);
	return node;
}
/** Lucide icons (ISC licence) as the paths of their 24×24 grid, drawn in the button's text colour. */
const ICONS = {
	back: ["m15 18-6-6 6-6"],
	map: [
		"M6.5 16.5 17.5 6.5M7 18h8.5",
		"M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
		"M21 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
		"M20.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0"
	],
	list: ["M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"],
	bell: ["M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", "M10.3 21a1.94 1.94 0 0 0 3.4 0"],
	gear: ["M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z", "M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"],
	slidersHorizontal: [
		"M10 5H3",
		"M12 19H3",
		"M14 3v4",
		"M16 17v4",
		"M21 12h-9",
		"M21 19h-5",
		"M21 5h-7",
		"M8 10v4",
		"M8 12H3"
	],
	rotateCcw: ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5"],
	hammer: [
		"m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9",
		"m18 15 4-4",
		"m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"
	],
	check: ["M20 6 9 17l-5-5"],
	play: ["M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"],
	x: ["M18 6 6 18", "m6 6 12 12"],
	checkCheck: ["M18 6 7 17l-5-5", "m22 10-7.5 7.5L13 16"]
};
function icon(name) {
	return svg("svg", {
		class: "k-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true"
	}, ...ICONS[name].map((d) => svg("path", { d })));
}
/** The icon of each delivery past `open`: each differs by its shape, so no colour is needed to tell them apart. */
const DELIVERY_ICONS = {
	built: "hammer",
	verified: "check",
	unmet: "x",
	accepted: "checkCheck"
};
/**
* The mark of a story's or bug's delivery past `open`: its icon in a small disc on the upper
* right of a star reaching `reach`. The star's detail line names the delivery in words.
*/
function markNode$1(delivery, reach) {
	const at = reach * Math.SQRT1_2 + R.mark / 2;
	const size = R.mark * 1.4;
	return svg("g", {
		class: `k-mark dl-${delivery}`,
		transform: `translate(${at.toFixed(1)},${(-at).toFixed(1)})`
	}, svg("circle", {
		class: "k-mark-disc",
		r: R.mark
	}), svg("svg", {
		class: "k-mark-icon",
		x: -size / 2,
		y: -size / 2,
		width: size,
		height: size,
		viewBox: "0 0 24 24"
	}, ...ICONS[DELIVERY_ICONS[delivery]].map((d) => svg("path", { d }))));
}
/**
* A ring as a track and an arc over the done share, clockwise from twelve o'clock. Without anything
* done the arc is left out, since its round cap would still show a dot; a waiting door's ring is
* dashed all round instead.
*/
function ringNodes(ring, r) {
	const track = svg("circle", {
		class: "k-track",
		r
	});
	if (ring.done === 0 && ring.state !== "blocked") return [track];
	return [track, svg("circle", {
		class: "k-ring",
		r,
		pathLength: 100,
		"stroke-dasharray": `${ring.total === 0 ? 0 : ring.done / ring.total * 100} 100`,
		transform: "rotate(-90)"
	})];
}
/** The radii of a star's parts in field pixels, after the draft; a guest's are smaller. */
const R = {
	/** An epic's second ring. */
	outer: 19,
	door: 14,
	closedDoor: 10,
	/** The reach of a star without a ring. */
	plain: 9,
	halo: 17,
	guestHalo: 10,
	dash: 7.5,
	guestDash: 4.5,
	freeCore: 8,
	/** A free door's core, small so its ring reads as the star. */
	doorCore: 5,
	guestFreeCore: 5,
	/** How far a free door's glow reaches beyond its outermost ring. */
	glow: 9,
	core: 3.5,
	guestCore: 3,
	/** The radius of a delivery's mark. */
	mark: 6,
	/** The hit area reaches this far beyond the star. */
	hitMargin: 4,
	/** The baseline of the label below the star's reach. */
	labelGap: 15,
	/** The step from the label's baseline down to the detail line's. */
	detailGap: 14,
	/** The ring of a star with an agent at work on it or below it, beyond its reach. */
	agentRing: 5,
	/** The baseline of the badge above the star's reach, and the step up to the next line. */
	badgeGap: 12,
	lineGap: 24,
	/** The logo in a badge, its gap to the text, and the gap between the logos of a door's sign. */
	logo: 14,
	logoGap: 5,
	logoStep: 3,
	/** The pill behind a badge: its height and how far it reaches past logo and text. */
	pill: 24,
	pillPad: 7,
	goalHalo: 34,
	goalCore: 22,
	goalLabel: 50
};
/**
* The core or dashed outline of a star reaching `r`: a circle, or for an open bug a diamond of
* the same area, so a bug differs by its shape and not by its colour alone.
*/
function shape(bug, attrs, r) {
	if (!bug) return svg("circle", {
		...attrs,
		r
	});
	const half = r * Math.sqrt(Math.PI) / 2;
	return svg("rect", {
		...attrs,
		x: -half,
		y: -half,
		width: 2 * half,
		height: 2 * half,
		transform: "rotate(45)"
	});
}
/** How far a star's parts reach from its centre: its outer ring, its ring, or a plain star's room. */
function reachOf$1(star) {
	if (star.outer !== null) return R.outer;
	if (star.ring !== null) return star.state === "closed" ? R.closedDoor : R.door;
	return R.plain;
}
/** The text of a star's label, which `starNode` draws and `labelBox` measures. */
const labelText = (star) => starCaption(star, texts).label;
/** The box the label of the star at `p` covers, estimated from its characters. */
function labelBox(star, p) {
	const width = labelText(star).length * (star.guest ? GUEST_CHAR_PX : CHAR_PX);
	const baseline = p.y + reachOf$1(star) + R.labelGap;
	return {
		minX: p.x - width / 2,
		minY: baseline - 12,
		maxX: p.x + width / 2,
		maxY: baseline + 4
	};
}
/** What works at a badge's star, in words: the step of a run's worker, else a session. */
const badgeWork = (badge) => badge.step ?? texts.map.badge.session;
/** The host's state of a badge's terminal in words, null while the host does not name one. */
const badgeState = (badge) => badge.state === null ? null : texts.map.agentState[badge.state];
/** The text of a badge, the same on the star and in the node panel: what works there and the host's state. */
function badgeText(badge) {
	return texts.map.badge.live(badgeWork(badge), badgeState(badge));
}
/** The classes of a badge: at work, with the host's state. */
function badgeClass(badge) {
	return badge.state === null ? "k-running" : `k-running k-${badge.state}`;
}
/** The width of a pill's `logos` logos side by side and its `text`, without the pill around them. */
function pillInner(logos, text) {
	return (logos === 0 ? 0 : logos * R.logo + (logos - 1) * R.logoStep + R.logoGap) + text.length * BADGE_CHAR_PX;
}
/** Half the width of a badge's pill in field px, centred over its star. */
function badgeHalf(badge) {
	return pillInner(1, badgeText(badge)) / 2 + R.pillPad;
}
/** Half the width of a door's sign of the agents below it, `agents` their kinds, in field px. */
function countHalf(agents) {
	const text = texts.map.badge.agents(agents.length);
	return pillInner(doorLogos(agents).length, text) / 2 + R.pillPad;
}
/** A pill centred at `y` with its logos and text, over its star. */
function pillNode(pill, y) {
	const inner = pillInner(pill.logos.length, pill.text);
	const left = -inner / 2;
	const marks = pill.logos.map((agent, i) => {
		const logo = agentLogo(agent, R.logo);
		logo.setAttribute("x", String(left + i * (R.logo + R.logoStep)));
		logo.setAttribute("y", String(y - R.logo / 2));
		return logo;
	});
	const textX = left + pillInner(pill.logos.length, "");
	const frame = svg("rect", {
		class: "k-pill",
		x: left - R.pillPad,
		y: y - R.pill / 2,
		width: inner + 2 * R.pillPad,
		height: R.pill,
		rx: R.pill / 2
	});
	const label = svg("text", {
		class: "k-agent-text",
		x: textX,
		y,
		"dominant-baseline": "central"
	}, pill.text);
	return svg("g", { class: pill.className }, frame, ...marks, label);
}
/** A badge in its pill; a click on it opens the peek into its terminal (`.k-peek`). */
function badgeNode(badge, y) {
	return pillNode({
		logos: [badge.agent],
		text: badgeText(badge),
		className: `k-agent ${badgeClass(badge)} k-peek`
	}, y);
}
/** What stands above a star, from the bottom: its badge or who works below a door, then an open review. */
function aboveNodes(star, reach, badge, agents) {
	const base = -(reach + R.badgeGap);
	const pill = agentsPill(base - R.pill / 2 + 4, badge, agents);
	if (!star.review) return pill;
	const sign = svg("text", {
		class: "k-review-sign",
		y: base - pill.length * R.lineGap
	}, texts.map.reviewSign);
	return [...pill, sign];
}
/** The badge at a star or the sign of who works below its door, centred at `y`; none without either. */
function agentsPill(y, badge, agents) {
	if (badge !== null) return [badgeNode(badge, y)];
	if (agents.length === 0) return [];
	return [pillNode({
		logos: doorLogos(agents),
		text: texts.map.badge.agents(agents.length),
		className: "k-agent k-count k-running"
	}, y)];
}
/** The rings, glow or halo and the core or dashed outline of a star reaching `reach`. */
function bodyNodes$1(star, reach, glint) {
	const parts = [];
	const door = star.ring !== null;
	if (star.state === "free") parts.push(door ? svg("circle", {
		class: "k-glow",
		r: reach + R.glow
	}) : svg("circle", {
		class: "k-halo",
		r: star.guest ? R.guestHalo : R.halo
	}));
	if (star.outer !== null) parts.push(...ringNodes(star.outer, R.outer));
	if (star.ring !== null) parts.push(...ringNodes(star.ring, star.state === "closed" ? R.closedDoor : R.door));
	if (star.state === "blocked") parts.push(shape(star.bug, { class: "k-dash" }, star.guest ? R.guestDash : R.dash));
	else {
		const core = star.state === "free" ? star.guest ? R.guestFreeCore : door ? R.doorCore : R.freeCore : star.guest ? R.guestCore : R.core;
		parts.push(shape(star.bug, glint === null ? { class: "k-core" } : {
			class: "k-core k-glint k-anim",
			style: glint
		}, core));
	}
	return parts;
}
/**
* A label at `y` that shows `text` cut to its short form, and in full while its star is hovered,
* focused or selected.
*/
function labelNode(text, short, y) {
	return svg("text", {
		class: "k-label",
		y
	}, ...short === text ? [text] : [svg("tspan", { class: "k-short" }, short), svg("tspan", { class: "k-full" }, text)]);
}
/** The DOM id of the star `id`, which `frontNode` refers to. */
const starDomId = (id) => `k-star-${id}`;
/**
* A copy of the star `id` drawn above every star of the field, so no neighbour covers its unfolded
* label; null draws none, `extra` adds classes. It lets the pointer through to the star itself.
*/
function frontNode(id, extra = "") {
	const node = svg("use", {
		class: `k-front ${extra}`.trim(),
		"aria-hidden": "true"
	});
	showInFront(node, id);
	return node;
}
/** Shows the star `id` in the copy `front` made by `frontNode`; null empties it. */
function showInFront(front, id) {
	if (id === null) front.removeAttribute("href");
	else front.setAttribute("href", `#${starDomId(id)}`);
}
/** A star with its parts: hit area, rings, core or outline, label and detail line. */
function starNode(star, p, look) {
	const classes = [
		"k-star",
		`st-${star.state}`,
		...look.extra
	];
	if (star.ring !== null) classes.push("k-door");
	if (star.guest) classes.push("k-guest");
	if (star.bug) classes.push("k-bug");
	const reach = reachOf$1(star);
	const marked = markedDelivery(star);
	const { badge, agents } = look;
	const { label, facts, detail } = starCaption(star, texts);
	const tip = texts.map.tip([
		star.id,
		...facts,
		...badge === null ? [] : [badgeText(badge)],
		...agents.length === 0 ? [] : [texts.map.badge.agents(agents.length)],
		...star.review ? [texts.map.reviewSign] : []
	]);
	const parts = [svg("circle", {
		class: "k-hit",
		r: reach + R.hitMargin
	})];
	if (badge !== null || agents.length > 0) parts.push(svg("circle", {
		class: "k-agent-ring",
		r: reach + R.agentRing
	}));
	parts.push(...bodyNodes$1(star, reach, look.glint));
	if (marked !== null) parts.push(markNode$1(marked, reach));
	parts.push(labelNode(star.guest ? label : star.title, label, reach + R.labelGap));
	if (detail.length > 0) parts.push(svg("text", {
		class: "k-label k-detail",
		y: reach + R.labelGap + R.detailGap
	}, texts.map.tip(detail)));
	parts.push(...aboveNodes(star, reach, badge, agents));
	const node = svg("g", {
		class: classes.join(" "),
		transform: `translate(${p.x},${p.y})`,
		tabindex: -1,
		role: "button",
		id: starDomId(star.id),
		"data-id": star.id
	}, ...parts);
	node.setAttribute("aria-label", texts.map.starLabel(star.title, tip));
	return node;
}
/** The animation delay that starts a wave at `p` when the pulse head reaches it, `shift` seconds later. */
function delay(p, horizontal, pulse, shift = 0) {
	const period = pulsePeriod(pulse);
	return `animation-delay:${((pulseStart(p, horizontal, pulse) + shift) % period - period).toFixed(3)}s`;
}
function goalNode(field, p, horizontal, pulse, dim) {
	const hit = arriving(field, "@goal") ? [svg("circle", {
		class: "k-wave k-anim",
		r: R.goalHalo,
		style: delay(p, horizontal, pulse)
	})] : [];
	const waves = field.reached ? [0, pulsePeriod(pulse) / 2].map((shift) => svg("circle", {
		class: "k-wave k-gold k-anim",
		r: R.goalCore,
		style: delay(p, horizontal, pulse, shift)
	})) : [];
	return svg("g", {
		class: `k-star k-goal${dim ? " k-dim" : ""}`,
		transform: `translate(${p.x},${p.y})`
	}, ...waves, ...hit, svg("circle", {
		class: "k-halo",
		r: R.goalHalo
	}), svg("circle", {
		class: "k-core",
		r: R.goalCore
	}), svg("path", {
		class: "k-flag",
		transform: "translate(-9,-10) scale(0.8)",
		d: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22v-7"
	}), labelNode(field.title, shorten(field.title, texts), R.goalLabel));
}
/** How far a ring of the constellation runs on past its first and last star, in field pixels. */
const ORBIT_RUN = 16;
/** The ring `o` of the constellation round `goal` as a faint arc, a little longer than its stars reach. */
function orbitNode(o, goal) {
	const run = ORBIT_RUN / o.r;
	const at = (angle) => `${(goal.x + o.r * Math.cos(angle)).toFixed(1)},${(goal.y + o.r * Math.sin(angle)).toFixed(1)}`;
	const large = o.to - o.from + 2 * run > Math.PI ? 1 : 0;
	return svg("path", {
		class: "k-orbit",
		d: `M${at(o.from - run)} A${o.r},${o.r} 0 ${large} 1 ${at(o.to + run)}`,
		"vector-effect": "non-scaling-stroke"
	});
}
/**
* Lets every star and the goal that moved from `before` to `after` glide from its old place; a
* new star fades in. The lanes, waves and pulse, drawn at once at their new places, fade in
* behind them. Nothing happens while nothing moved.
*/
function glide(world, before, after) {
	const moved = movedIds(before, after);
	if (moved.length === 0) return;
	const options = {
		duration: GLIDE.ms,
		easing: GLIDE.easing
	};
	const nodeOf = (id) => world.querySelector(id === "@goal" ? ".k-goal" : `.k-star[data-id="${CSS.escape(id)}"]`);
	for (const id of moved) {
		const was = before.get(id);
		const p = after.get(id);
		if (was === void 0 || p === void 0) continue;
		nodeOf(id)?.animate([{ transform: `translate(${was.x}px,${was.y}px)` }, { transform: `translate(${p.x}px,${p.y}px)` }], options);
	}
	for (const id of after.keys()) if (!before.has(id)) nodeOf(id)?.animate([{ opacity: 0 }, { opacity: 1 }], options);
	for (const layer of world.querySelectorAll(".k-behind, .k-pulse")) layer.animate([
		{ opacity: 0 },
		{
			opacity: 0,
			offset: GLIDE.hidden
		},
		{ opacity: 1 }
	], options);
}
/**
* The pulse over the open lanes and through the rings of the waiting stars they reach: both drawn
* once, seen through a mask of repeating gradients that CSS moves by one gap per period. Upright
* the heads rise, horizontal they run to the right; `pulseStart` reads the same timeline. The
* lanes' layer goes behind the stars, the rings' above them, since a waiting star's outline would
* cover its lit dashes.
*/
function pulseNodes(lanes, rings, box, horizontal, pulse) {
	if (lanes.length === 0) return {
		behind: [],
		above: []
	};
	const { gap, length } = pulse;
	const reach = pulse.glow + R.halo;
	const x = box.minX - reach;
	const y = box.minY - reach;
	const width = box.maxX - box.minX + 2 * reach;
	const height = box.maxY - box.minY + 2 * reach;
	const front = pulseFront(pulse);
	const gradient = svg("linearGradient", {
		id: "k-pulse-grad",
		gradientUnits: "userSpaceOnUse",
		spreadMethod: "repeat",
		x1: 0,
		y1: 0,
		x2: horizontal ? gap : 0,
		y2: horizontal ? 0 : -gap
	}, svg("stop", {
		offset: 0,
		"stop-color": "#fff",
		"stop-opacity": 0
	}), svg("stop", {
		offset: (gap - length) / gap,
		"stop-color": "#fff",
		"stop-opacity": 0
	}), svg("stop", {
		offset: (gap - front) / gap,
		"stop-color": "#fff",
		"stop-opacity": 1
	}), svg("stop", {
		offset: 1,
		"stop-color": "#fff",
		"stop-opacity": 0
	}));
	const band = horizontal ? svg("rect", {
		x: x - gap,
		y,
		width: width + gap,
		height,
		fill: "url(#k-pulse-grad)"
	}) : svg("rect", {
		x,
		y,
		width,
		height: height + gap,
		fill: "url(#k-pulse-grad)"
	});
	const mask = svg("mask", {
		id: "k-pulse-mask",
		maskUnits: "userSpaceOnUse",
		x,
		y,
		width,
		height
	}, svg("g", { class: "k-pulse-run k-anim" }, band));
	const lane = (cls) => lanes.map((d) => svg("path", {
		class: cls,
		d,
		"vector-effect": "non-scaling-stroke"
	}));
	return {
		behind: [svg("defs", {}, gradient, mask), svg("g", {
			class: "k-pulse",
			mask: "url(#k-pulse-mask)"
		}, ...lane("k-pulse-glow"), ...lane("k-pulse-core"))],
		above: rings.length === 0 ? [] : [svg("g", {
			class: "k-pulse k-pulse-ring",
			mask: "url(#k-pulse-mask)"
		}, ...rings.map((r) => svg("g", { transform: `translate(${r.p.x},${r.p.y})` }, shape(r.bug, { class: "k-pulse-core" }, R.dash))))]
	};
}
/** The wave a free star at `p` sends with each pulse. */
function waveNode(star, p, dim, timing) {
	return svg("circle", {
		class: `k-wave k-anim${star.bug ? " k-bug" : ""}${dim ? " k-dim" : ""}`,
		cx: p.x,
		cy: p.y,
		r: R.halo,
		style: delay(p, timing.horizontal, timing.pulse)
	});
}
/** The gradients the field shares: the goal's gold and a free door's glow. */
function fieldDefs() {
	return svg("defs", {}, svg("linearGradient", {
		id: "k-gold",
		x1: 0,
		y1: 0,
		x2: 1,
		y2: 1
	}, svg("stop", {
		offset: 0,
		"stop-color": GOLD_HI
	}), svg("stop", {
		offset: 1,
		"stop-color": GOLD_LO
	})), svg("radialGradient", { id: "k-glow" }, svg("stop", {
		class: "k-glow-stop",
		offset: 0,
		"stop-opacity": .12
	}), svg("stop", {
		class: "k-glow-stop",
		offset: .6,
		"stop-opacity": .16
	}), svg("stop", {
		class: "k-glow-stop",
		offset: 1,
		"stop-opacity": 0
	})));
}
// src/host/plugin-ui/editor-head.ts
function createEditorHead(name, initial, pick, projectRequest) {
	let project = name;
	let current = editorLocation(initial);
	let workViews = true;
	let workView = current.page === "work" ? current.view : "map";
	let mapPath = [{ label: project }];
	let backToParent = null;
	const back = iconButton("back", texts.shell.back, () => backToParent?.());
	const path = element("nav", "t-path");
	path.setAttribute("aria-label", texts.shell.crumbs);
	const breadcrumbs = el("div", "t-breadcrumbs", back, path);
	const map = tab("t-view", () => pick("map"), icon("map"), el("span", "t-view-label", texts.views.map));
	const list = tab("t-view", () => pick("list"), icon("list"), el("span", "t-view-label", texts.views.list));
	for (const [control, label] of [[map, texts.views.map], [list, texts.views.list]]) {
		control.title = label;
		control.setAttribute("aria-label", label);
	}
	const views = tabList$1("t-views", texts.views.label, map, list);
	const divider = element("span", "t-divider");
	const work = tab("t-tab", () => pick(workView), texts.shell.work);
	const count = element("span", "t-count");
	const runs = tab("t-tab", () => pick("runs"), `${texts.runs.tab} `, count);
	const tabs = tabList$1("t-tabs", texts.shell.pages, work, runs);
	const waitingCount = element("span", "t-waiting-count");
	const waiting = button("t-waiting", () => pick("runs"), icon("bell"), waitingCount, el("span", "t-waiting-label", ` ${texts.shell.waiting}`));
	waiting.title = texts.shell.waitingHint;
	waiting.hidden = true;
	const gear = iconButton("gear", texts.settings.tab, () => pick("settings"));
	const agents = agentsMenu(projectRequest, () => pick("companion"));
	const actions = el("div", "t-head-actions", waiting, agents.view, gear);
	const view = element("header", "t-head");
	const narrow = matchMedia("(width < 640px)");
	function arrange() {
		const focused = document.activeElement;
		view.replaceChildren(...narrow.matches ? [
			tabs,
			actions,
			breadcrumbs,
			views,
			divider
		] : [
			breadcrumbs,
			views,
			divider,
			tabs,
			actions
		]);
		if (focused && focused instanceof HTMLElement && view.contains(focused)) focused.focus();
	}
	arrange();
	narrow.addEventListener("change", arrange);
	function drawPath() {
		const active = current.page === "runs" ? [{ label: project }, { label: texts.runs.tab }] : current.page === "settings" ? [{ label: project }, { label: texts.settings.tab }] : current.page === "companion" ? [{ label: project }, { label: texts.companion.title }] : current.view === "map" ? mapPath : [{ label: project }];
		back.disabled = current.page !== "work" || current.view !== "map" || backToParent === null;
		path.title = active.map(({ label }) => label).join(` ${texts.map.crumbSep} `);
		const visible = active.length > 3 ? [
			active[0],
			null,
			...active.slice(-2)
		] : active;
		path.replaceChildren();
		for (const [index, crumb] of visible.entries()) {
			if (index > 0) path.append(separator(texts.map.crumbSep));
			if (crumb === null) {
				path.append(separator("…"));
				continue;
			}
			const node = crumb.open === void 0 ? element("span", "t-crumb", crumb.label) : button("t-crumb", crumb.open, crumb.label);
			if (index === visible.length - 1) node.setAttribute("aria-current", "page");
			path.append(node);
		}
	}
	function show() {
		const onWork = current.page === "work";
		views.hidden = !onWork || !workViews;
		divider.hidden = views.hidden;
		work.setAttribute("aria-selected", String(onWork));
		runs.setAttribute("aria-selected", String(current.page === "runs"));
		gear.setAttribute("aria-pressed", String(current.page === "settings"));
		agents.trigger.setAttribute("aria-pressed", String(current.page === "companion"));
		map.setAttribute("aria-selected", String(onWork && current.view === "map"));
		list.setAttribute("aria-selected", String(onWork && current.view === "list"));
		drawPath();
	}
	show();
	return {
		view,
		feedback: agents.feedback,
		turn(page) {
			const previous = current.page;
			current = editorLocation(page);
			if (current.page === "work") workView = current.view;
			show();
			if (current.page !== previous) ({
				work,
				runs,
				settings: gear,
				companion: agents.trigger
			})[current.page].focus();
		},
		updateProject(name) {
			if (mapPath.length === 1) mapPath = [{ label: name }];
			project = name;
			drawPath();
		},
		updateMapPath(path, back) {
			mapPath = path;
			backToParent = back;
			if (current.page === "work" && current.view === "map") drawPath();
		},
		updateRunCount(total) {
			count.textContent = total === null ? "" : String(total);
		},
		showWorkViews(available) {
			if (available === workViews) return;
			workViews = available;
			show();
		},
		updateWaitingCount(total) {
			waiting.hidden = total === null || total === 0;
			if (total === null || total === 0) return;
			waitingCount.textContent = String(total);
			waiting.setAttribute("aria-label", `${total} ${texts.shell.waiting}`);
		},
		close() {
			agents.close();
			narrow.removeEventListener("change", arrange);
		}
	};
}
function tabList$1(className, label, ...tabs) {
	const view = el("div", className, ...tabs);
	view.setAttribute("role", "tablist");
	view.setAttribute("aria-label", label);
	tabs.forEach((tab, index) => {
		tab.addEventListener("keydown", (event) => {
			const last = tabs.length - 1;
			const next = {
				ArrowLeft: index === 0 ? last : index - 1,
				ArrowRight: index === last ? 0 : index + 1,
				Home: 0,
				End: last
			}[event.key];
			if (next === void 0) return;
			event.preventDefault();
			tabs[next]?.focus();
		});
	});
	return view;
}
function tab(className, pick, ...children) {
	const control = button(className, pick, ...children);
	control.setAttribute("role", "tab");
	return control;
}
function iconButton(name, label, pick) {
	const control = button("t-head-icon", pick, icon(name));
	control.title = label;
	control.setAttribute("aria-label", label);
	return control;
}
function separator(text) {
	const node = element("span", "t-path-sep", text);
	node.setAttribute("aria-hidden", "true");
	return node;
}
/**
* The memory that starts as `first`. `save` answers why a state was not kept, null when it was;
* `report` hears that answer of every save.
*/
function createEditorMemory(first, save, report) {
	let state = first;
	let waiting = null;
	const flush = async () => {
		if (waiting === null) return;
		clearTimeout(waiting);
		waiting = null;
		report(await save(state));
	};
	return {
		state: () => state,
		remember(change) {
			const next = {
				...state,
				...change
			};
			if (JSON.stringify(next) === JSON.stringify(state)) return;
			state = next;
			if (waiting !== null) clearTimeout(waiting);
			waiting = setTimeout(() => void flush(), 300);
		},
		flush
	};
}
// src/host/plugin-ui/editor-project.ts
/** How long the editor rests after taking in a change before it takes in the next. */
const REFRESH_REST_MS = 2e3;
/** How long a new focus must hold before the editor takes it as the workspace it is seen in. */
const FOCUS_SETTLE_MS = 1e3;
/** The project folder the marker file holds, null for an empty one. */
async function markerFolder(transport, notInEditor) {
	if (transport.readMarker === void 0) throw new Error(notInEditor);
	const text = (await transport.readMarker()).trim();
	return text === "" ? null : text;
}
/**
* The project of an editor on a marker file holding `folder`. An empty file means the project of
* the focused workspace, which the editor asks for once and then names in each request: the focus
* moves on while the host keeps the editor.
*/
async function projectOfMarker(transport, folder) {
	if (folder !== null) return {
		marker: "folder",
		request: { project: folder }
	};
	return focusedProject(transport);
}
async function focusedProject(transport) {
	const answer = await transport.request(requests.projectFocused, {});
	return answer.kind === "focused" ? {
		marker: "empty",
		request: { project: answer.project },
		workspace: answer.workspace
	} : {
		marker: "empty",
		request: { project: null },
		workspace: null
	};
}
/**
* Corrects the project of an editor on an empty marker file while it opens. Right after a switch
* the host may still name the workspace left behind, so an editor that is on screen while the host
* focuses another workspace shows that workspace's project, and `moved` hears it. Once a focus held
* `FOCUS_SETTLE_MS` while the editor was on screen, the editor keeps its project: a later focus
* is the user working elsewhere, and a hidden frame may still count as on screen.
*/
function followFocus(transport, opened, seen, moved) {
	if (opened.marker === "folder") return;
	const own = opened;
	let focus = own.workspace;
	let settled = false;
	const check = paced(async () => {
		if (settled) return;
		await rest(FOCUS_SETTLE_MS);
		await seen();
		if (focus === own.workspace) {
			settle();
			return;
		}
		let next;
		try {
			next = await focusedProject(transport);
		} catch (error) {
			console.error(`${requests.projectFocused} failed: ${reasonOf$1(error)}`);
			return;
		}
		if (next.workspace === null) return;
		settle();
		if (next.request.project !== own.request.project) moved(next.request);
	}, 0, seen);
	const focusChanges = transport.onWorkspace((workspace) => {
		focus = workspace;
		check.ask();
	});
	function settle() {
		settled = true;
		focusChanges.dispose();
	}
}
/**
* Watches the project's work store through the worker and calls `refresh` at once and after each
* change, until the returned function is called. The renewal keeps the worker busy, so the host does
* not stop it while the editor is open; should the host stop it anyway, the next renewal starts it with
* a new watch, and `refresh` catches up.
*/
function followWork(transport, project, refresh, seen) {
	let stopped = false;
	let watch;
	let failed = false;
	/** Whether changes may have passed unheard since the renewal before. */
	const renew = async () => {
		let answer;
		try {
			answer = await transport.request(requests.workWatch, project);
		} catch (error) {
			console.error(`${requests.workWatch} failed: ${reasonOf$1(error)}`);
			failed = true;
			return false;
		}
		const before = watch;
		watch = answer.kind === "watching" ? answer.watchId : null;
		const missed = failed || before !== void 0 && before !== watch;
		failed = false;
		return missed;
	};
	const changes = paced(async () => {
		if (!stopped) await renew();
		if (!stopped) await refresh();
	}, REFRESH_REST_MS, seen);
	const heard = transport.on(events.workChanged, (payload) => {
		if (payload.project === project.project) changes.ask();
	});
	changes.now();
	const renewal = setInterval(() => void renew().then((missed) => {
		if (missed) changes.ask();
	}), WATCH_RENEWAL_MS);
	return () => {
		stopped = true;
		heard.dispose();
		clearInterval(renewal);
	};
}
function reasonOf$1(error) {
	return error instanceof Error ? error.message : String(error);
}
// src/host/plugin-ui/map/css.ts
/**
* The frames per second of pulse and waves: every animation steps instead of easing, so
* Chromium repaints the field 24 times a second rather than with every display frame.
*/
const FPS = 24;
/** The dashes of an open lane, which the pulse lights up, and of a waiting star's outline. */
const LANE_DASH = "3 5";
const STAR_DASH = "3 3.6";
/** The width of a door's ring and its track. */
const RING_WIDTH = 3;
/** A keyframe selector at `share` of an animation. */
const percent = (share) => `${Math.round(share * 1e3) / 10}%`;
const MAP_CSS = `
.k-root{height:100%;display:flex;flex-direction:column;min-height:0}
.k-head{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px;padding:var(--t-head-bottom) var(--t-page-side);border-bottom:1px solid var(--oxo-border)}
.k-head-notes{display:flex;flex-wrap:wrap;gap:0 8px;min-width:0}
.k-head-notes:has(.k-fail:empty:only-child){display:none}
.k-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;margin-inline-start:auto}
button.k-btn{all:unset;box-sizing:border-box;height:28px;display:flex;align-items:center;padding:0 10px;border-radius:6px;font-size:1rem;color:var(--oxo-foreground);cursor:pointer;white-space:nowrap}
.k-actions button.k-btn{min-width:0;height:var(--t-head-row);justify-content:center}
.k-refresh{min-height:24px;padding:0 6px;border:1px solid var(--oxo-border);border-radius:6px;background:var(--oxo-background);color:var(--oxo-foreground);font:inherit}
.k-refresh:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
button.k-btn:hover{background:var(--oxo-muted)}
button.k-btn:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
button.k-btn:disabled{color:var(--oxo-muted-foreground);cursor:default;background:none}
button.k-btn.k-primary{background:var(--oxo-primary);color:var(--oxo-primary-foreground,var(--oxo-background));font-weight:500}
button.k-btn.k-primary:hover{background:var(--oxo-primary);opacity:.9}
.k-field{position:relative;flex:1;min-height:0;overflow:hidden;background:var(--oxo-background)}
.k-svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;cursor:grab}
.k-svg:active{cursor:grabbing}
.k-world{transform-origin:0 0}
.k-world.k-ride{transition:transform ${RIDE.ms}ms ${RIDE.easing}}
.k-title{position:absolute;left:24px;top:12px;display:flex;flex-direction:column;gap:4px;pointer-events:none}
.k-eyebrow{font-size:calc(11rem / 13);letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:var(--oxo-muted-foreground)}
.k-name-big{font-size:calc(24rem / 13);font-weight:600;letter-spacing:-.014em;color:var(--oxo-foreground)}
.k-caption{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);font-variant-numeric:tabular-nums}
.k-lane{fill:none;stroke-linecap:round;pointer-events:none}
.k-lane-open{stroke:var(--oxo-muted-foreground);stroke-opacity:.38;stroke-width:1.1;stroke-dasharray:${LANE_DASH}}
.k-star{cursor:pointer;outline:none}
.k-star .k-core{fill:var(--oxo-muted-foreground)}
.k-star .k-label{font:500 12px system-ui,sans-serif;text-anchor:middle;fill:var(--oxo-muted-foreground);paint-order:stroke;stroke:var(--oxo-background);stroke-width:3px;stroke-linejoin:round;pointer-events:none}
.k-star.st-closed .k-core{opacity:.7}
.k-star.st-free .k-core{fill:var(--oxo-primary)}
.k-star.st-free .k-halo{fill:var(--oxo-primary);opacity:.2}
.k-glow{fill:url(#k-glow);pointer-events:none}
.k-glow-stop{stop-color:var(--oxo-primary)}
.k-star.st-free .k-label{fill:var(--oxo-foreground);font-weight:600}
.k-star .k-dash{fill:var(--oxo-background);stroke:var(--oxo-muted-foreground);stroke-opacity:.38;stroke-width:1.1;stroke-dasharray:${STAR_DASH}}
.k-star.st-blocked .k-label{opacity:.7}
.k-star.k-quiet .k-label{opacity:0}
.k-full{display:none}
.k-star:is(:hover,:focus-visible,.k-sel,.k-lit) .k-full{display:inline}
.k-star:is(:hover,:focus-visible,.k-sel,.k-lit) .k-short{display:none}
.k-orbit{fill:none;stroke:var(--oxo-border);stroke-width:1;pointer-events:none}
.k-keys{position:absolute;right:24px;bottom:16px;text-align:right;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);pointer-events:none;opacity:0;transition:opacity .15s}
.k-field:has(.k-star:focus-visible) .k-keys{opacity:1}
.k-lane.k-near{stroke:var(--oxo-primary);stroke-opacity:.95;stroke-width:2}
.k-star.k-near .k-label{opacity:1}
.k-glint{transform-box:fill-box;transform-origin:center}
.k-star:is(:hover,:focus-visible,.k-lit) .k-label{opacity:1}
.k-star:focus-visible .k-hit{stroke:var(--oxo-ring);stroke-width:2}
.k-hit{fill:transparent}
.k-front{pointer-events:none}
.k-track{fill:none;stroke:var(--oxo-foreground);stroke-opacity:.1;stroke-width:${RING_WIDTH}}
.k-ring{fill:none;stroke-width:${RING_WIDTH};stroke:var(--oxo-muted-foreground);stroke-linecap:round}
.k-star.st-free .k-ring{stroke:var(--oxo-primary)}
.k-star.st-blocked .k-ring{stroke-dasharray:${STAR_DASH};stroke-linecap:butt;stroke-opacity:.38}
.k-star.k-bug .k-core{fill:var(--oxo-destructive)}
.k-star.k-bug .k-dash{stroke:var(--oxo-destructive)}
.k-star.k-bug .k-halo{fill:var(--oxo-destructive)}
.k-star.k-guest{opacity:.6}
.k-mark{pointer-events:none}
.k-mark-disc{fill:var(--oxo-background);stroke:currentColor;stroke-width:1.2}
.k-mark-icon{fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.k-mark.dl-built{color:var(--oxo-muted-foreground)}
.k-mark.dl-verified,.k-mark.dl-accepted{color:var(--oxo-primary)}
.k-mark.dl-unmet{color:var(--oxo-destructive)}
.k-star.k-guest .k-label{font:400 10px ui-monospace,monospace;fill:var(--oxo-muted-foreground)}
.k-star .k-label.k-detail{display:none;font:400 11px system-ui,sans-serif;fill:var(--oxo-muted-foreground)}
.k-star:is(:hover,:focus-visible,.k-sel,.k-lit) .k-label.k-detail{display:inline}
.k-goal .k-core{fill:url(#k-gold)}
.k-goal .k-halo{fill:${GOLD_LO};opacity:.16}
.k-goal .k-flag{fill:none;stroke:var(--oxo-background);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.k-goal .k-label{font:600 14px system-ui,sans-serif;fill:var(--oxo-foreground)}
.k-goal{cursor:default}
button.k-switch{gap:6px}
.k-sw{position:relative;width:26px;height:14px;border-radius:7px;background:var(--oxo-border);flex:none}
.k-sw::after{content:'';position:absolute;top:2px;left:2px;width:10px;height:10px;border-radius:50%;background:var(--oxo-background);transition:left .12s}
button.k-switch[aria-checked="true"] .k-sw{background:var(--oxo-primary)}
button.k-switch[aria-checked="true"] .k-sw::after{left:14px}
.k-fail{font-size:calc(12rem / 13);color:var(--oxo-destructive);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-pulse{pointer-events:none}
.k-pulse-glow,.k-pulse-core{fill:none;stroke:var(--oxo-primary)}
.k-pulse-glow{stroke-linecap:round}
.k-pulse-core{stroke-linecap:round;stroke-dasharray:${LANE_DASH}}
.k-pulse-ring .k-pulse-core{stroke-linecap:butt;stroke-dasharray:${STAR_DASH}}
.k-horizontal .k-pulse-run{animation-name:k-run-right}
.k-wave{pointer-events:none;fill:none;stroke:var(--oxo-primary);stroke-width:1.5;opacity:0;transform-box:fill-box;transform-origin:center}
.k-wave.k-bug{stroke:var(--oxo-destructive)}
.k-wave.k-gold{stroke:${GOLD_LO}}
@keyframes k-wave{0%{transform:scale(1);opacity:${WAVE.opacity}}${percent(WAVE.end)},100%{transform:scale(${WAVE.scale});opacity:0}}
.k-root.k-paused .k-anim{animation-play-state:paused}
.k-root.k-still .k-anim{animation:none}
.k-still .k-pulse,.k-still .k-wave{display:none}
@media (prefers-reduced-motion:reduce){.k-root .k-anim{animation:none}.k-pulse,.k-wave{display:none}}
button.k-btn[aria-expanded="true"]{background:var(--oxo-muted)}
.k-icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
button.k-btn.k-icon-btn{width:28px;padding:0;justify-content:center}
button.k-act .k-icon{width:14px;height:14px;margin-right:6px}
.k-tune{position:absolute;right:16px;top:16px;box-sizing:border-box;width:300px;max-width:calc(100% - 32px);padding:16px;display:flex;flex-direction:column;gap:12px;border:1px solid var(--oxo-border);border-radius:12px;background:var(--oxo-card);color:var(--oxo-foreground);z-index:1}
.k-field:has(.k-node) .k-tune{right:352px}
.k-tune-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.k-tune label{display:flex;flex-direction:column;gap:4px;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.k-tune-input{display:flex;align-items:center;gap:6px;height:28px;padding:0 8px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background)}
.k-tune-input:focus-within{outline:2px solid var(--oxo-ring);outline-offset:1px}
.k-tune-input:has(input[aria-invalid="true"]){border-color:var(--oxo-destructive)}
.k-tune input{all:unset;min-width:0;flex:1;font:calc(12rem / 13) ui-monospace,monospace;color:var(--oxo-foreground)}
.k-tune input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.k-tune-unit{font:calc(12rem / 13) ui-monospace,monospace;color:var(--oxo-muted-foreground)}
.k-tune-hint{font-size:calc(11rem / 13);min-height:14px;color:var(--oxo-destructive)}
.k-tune-actions{display:flex;justify-content:space-between}
.k-dim{opacity:.25}
.k-star.k-sel .k-hit{stroke:var(--oxo-primary);stroke-width:2}
.k-star.k-sel .k-label{opacity:1}
.k-node{position:absolute;right:16px;top:16px;box-sizing:border-box;width:320px;max-width:calc(100% - 32px);max-height:calc(100% - 32px);overflow:auto;padding:16px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--oxo-border);border-radius:12px;background:var(--oxo-card);color:var(--oxo-foreground)}
.k-node-title{font-size:calc(16rem / 13);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.k-mono{font:calc(12rem / 13) ui-monospace,monospace;color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.k-node-state{display:flex;align-items:center;gap:8px;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);font-variant-numeric:tabular-nums}
.k-badge{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:999px;background:var(--oxo-muted);color:var(--oxo-foreground);font-weight:500}
.k-badge::before{content:'';box-sizing:border-box;width:8px;height:8px;border-radius:50%;background:var(--oxo-muted-foreground)}
.k-badge.st-free::before{background:var(--oxo-primary)}
.k-badge.dl-unmet::before{background:var(--oxo-destructive)}
.k-badge:is(.dl-verified,.dl-accepted)::before{background:var(--oxo-primary)}
.k-badge.st-blocked::before{background:transparent;border:1.5px dashed var(--oxo-muted-foreground)}
.k-node-rel{font-size:1rem;color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.k-node-actions{display:flex;gap:8px;flex-wrap:wrap}
button.k-act{all:unset;box-sizing:border-box;height:26px;display:flex;align-items:center;padding:0 10px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);font-size:calc(12rem / 13);color:var(--oxo-foreground);cursor:pointer;white-space:nowrap}
button.k-act[hidden]{display:none}
button.k-act:hover{background:var(--oxo-muted)}
button.k-act:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
button.k-act.k-primary{background:var(--oxo-primary);border-color:var(--oxo-primary);color:var(--oxo-primary-foreground,var(--oxo-background));font-weight:500}
button.k-act:disabled{opacity:.55;cursor:default}
button.k-act.k-primary:disabled:hover{background:var(--oxo-primary)}
button.k-act.k-ghost{background:transparent;border-color:transparent}
button.k-act.k-ghost:hover{background:var(--oxo-muted)}
.k-node-fail{font-size:1rem;line-height:1.45;color:var(--oxo-foreground);display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:10px;border:1px solid var(--oxo-destructive);overflow-wrap:anywhere;white-space:pre-wrap}
.k-node-fail strong{color:var(--oxo-destructive)}
.k-agent{font:600 11px system-ui,sans-serif}
.k-agent:not(.k-peek){pointer-events:none}
.k-agent .k-pill{fill:var(--oxo-card,var(--oxo-background));stroke:var(--oxo-border);stroke-width:1}
.k-agent-text{fill:var(--oxo-foreground)}
.k-agent,.k-review-sign{transform:scale(var(--k-lift,1));transform-origin:0 0}
.k-agent.k-running .k-pill{stroke:var(--oxo-primary)}
.k-agent.k-waiting .k-pill,.k-agent.k-blocked .k-pill{stroke:var(--oxo-warning,var(--oxo-primary));stroke-width:1.5}
/* The peek inherits the star's pointer events, so the copy in front (.k-front) lets them through. */
.k-agent.k-peek{cursor:pointer}
.k-agent.k-peek:hover .k-pill{fill:var(--oxo-muted)}
.k-agent-ring{fill:none;stroke:var(--oxo-primary);stroke-width:1.5}
.k-review-sign{font:600 11px system-ui,sans-serif;text-anchor:middle;fill:var(--oxo-warning,var(--oxo-primary));paint-order:stroke;stroke:var(--oxo-background);stroke-width:4px;stroke-linejoin:round;pointer-events:none}
button.k-btn.k-reviews{color:var(--oxo-warning,var(--oxo-primary));font-weight:600}
.k-badge.k-review{color:var(--oxo-warning,var(--oxo-primary));font-weight:600}
.k-badge.k-review::before{display:none}
.k-badge.k-running::before{background:var(--oxo-primary)}
.k-badge .agent-logo{margin-left:-2px}
.k-agents{position:absolute;left:16px;bottom:16px;box-sizing:border-box;max-width:min(320px,calc(100% - 32px));max-height:calc(100% - 120px);display:flex;flex-direction:column;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);color:var(--oxo-foreground)}
button.k-btn.k-agents-toggle{height:32px;gap:6px;font-size:calc(12rem / 13);font-weight:600;color:var(--oxo-muted-foreground)}
.k-twisty{width:10px;display:inline-block}
.k-agents-list{list-style:none;margin:0;padding:0 4px 6px;overflow:auto;display:flex;flex-direction:column;gap:2px}
.k-agents-entry{all:unset;box-sizing:border-box;min-height:28px;width:100%;display:flex;align-items:center;gap:8px;padding:2px 8px;border-radius:6px;font-size:1rem}
button.k-agents-entry{cursor:pointer}
button.k-agents-entry:hover{background:var(--oxo-muted)}
button.k-agents-entry:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
.k-agents-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-agents-state{flex:none;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.k-agents-state.k-waiting,.k-agents-state.k-blocked{color:var(--oxo-warning,var(--oxo-primary));font-weight:600}
.k-agents-state.k-working{color:var(--oxo-primary)}
.k-agents-note{padding:4px 8px 6px;font-size:calc(12rem / 13);line-height:1.5;color:var(--oxo-muted-foreground);max-width:260px}
.k-agents-fail{color:var(--oxo-destructive);overflow-wrap:anywhere}
.k-peek-box{position:absolute;left:16px;right:16px;bottom:16px;box-sizing:border-box;max-width:760px;height:min(60%,460px);padding:12px 14px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--oxo-border);border-radius:12px;background:var(--oxo-card);color:var(--oxo-foreground);z-index:2}
.k-peek-head{display:flex;align-items:center;gap:8px;min-width:0}
.k-peek-title{font-size:calc(14rem / 13);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-peek-lines{flex:1;min-height:0;margin:0;padding:8px 10px;overflow:auto;border-radius:8px;background:var(--oxo-background);border:1px solid var(--oxo-border);font:calc(12rem / 13)/1.45 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;scrollbar-color:var(--oxo-border) transparent}
.k-peek-lines:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.k-peek-lines.k-peek-note{font-family:system-ui,sans-serif;font-size:1rem;color:var(--oxo-muted-foreground);white-space:normal}
.k-peek-lines.k-peek-fail{color:var(--oxo-destructive)}
.k-error{margin:24px 28px;padding:14px 16px;border-radius:10px;border:1px solid var(--oxo-destructive);color:var(--oxo-destructive);font-size:calc(14rem / 13);line-height:1.5;display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere;white-space:pre-wrap}
`;
/**
* The part of the map's CSS that follows the pulse: its widths, and the period and steps of the
* pulse's run, the waves and the glint. The map puts it into a style of its own.
*/
function pulseCss(pulse) {
	const period = pulsePeriod(pulse);
	const steps = (share) => `steps(${Math.max(1, Math.round(period * share * FPS))})`;
	return `
.k-pulse-glow{stroke-width:${pulse.glow};stroke-opacity:${pulse.opacity}}
.k-pulse-core{stroke-width:${pulse.core}}
.k-pulse-run{animation:k-run-up ${period}s ${steps(1)} infinite}
@keyframes k-run-up{to{transform:translateY(-${pulse.gap}px)}}
@keyframes k-run-right{to{transform:translateX(${pulse.gap}px)}}
.k-wave{animation:k-wave ${period}s ${steps(WAVE.end)} infinite}
.k-glint{animation:k-glint ${period}s infinite}
@keyframes k-glint{0%{transform:scale(1);fill:var(--oxo-muted-foreground);animation-timing-function:${steps(GLINT.peak)}}${percent(GLINT.peak)}{transform:scale(${GLINT.scale});fill:var(--oxo-primary);animation-timing-function:${steps(GLINT.end - GLINT.peak)}}${percent(GLINT.end)},100%{transform:scale(1);fill:var(--oxo-muted-foreground)}}
`;
}
// src/host/plugin-ui/map/tune.ts
/** Builds the card and returns the head's button that opens and closes it. */
function createTune(host) {
	const tuneButton = button("k-btn k-icon-btn", () => showTune(!tune.isConnected), icon("slidersHorizontal"));
	tuneButton.setAttribute("aria-label", texts.map.pulse.button);
	tuneButton.title = texts.map.pulse.button;
	tuneButton.setAttribute("aria-expanded", "false");
	const inputs = /* @__PURE__ */ new Map();
	/** The pulse last sent to `map.saveSettings`, or read with the settings. */
	let savedPulse = host.pulse();
	const grid = el("div", "k-tune-grid");
	for (const key of PULSE_KEYS) {
		const { label, unit } = texts.map.pulse.fields[key];
		const { min, max, step } = PULSE_LIMITS[key];
		const input = document.createElement("input");
		Object.assign(input, {
			type: "number",
			min: String(min),
			max: String(max),
			step: String(step)
		});
		input.addEventListener("input", () => tuned(false));
		input.addEventListener("change", () => tuned(true));
		inputs.set(key, input);
		grid.append(el("label", "", label, el("span", "k-tune-input", input, ...unit === "" ? [] : [el("span", "k-tune-unit", unit)])));
	}
	const hint = el("span", "k-tune-hint");
	hint.setAttribute("aria-live", "polite");
	const tune = el("section", "k-tune", el("span", "k-eyebrow", texts.map.pulse.eyebrow), el("span", "k-node-title", texts.map.pulse.title), grid, hint, el("div", "k-tune-actions", button("k-act k-ghost", () => {
		setPulse(DEFAULT_PULSE, true);
		fillInputs();
	}, icon("rotateCcw"), texts.map.pulse.reset), button("k-act", () => showTune(false), texts.map.pulse.close)));
	tune.setAttribute("aria-label", texts.map.pulse.title);
	tune.addEventListener("keydown", (event) => {
		if (event.key !== "Escape") return;
		event.stopPropagation();
		showTune(false);
		tuneButton.focus();
	});
	function showTune(open) {
		tuneButton.setAttribute("aria-expanded", String(open));
		if (!open) {
			tune.remove();
			return;
		}
		fillInputs();
		host.frame.append(tune);
		grid.querySelector("input")?.focus();
	}
	/** Shows the map's pulse in the fields, none of them marked. */
	function fillInputs() {
		const pulse = host.pulse();
		for (const [key, input] of inputs) {
			input.value = String(pulse[key]);
			input.setAttribute("aria-invalid", "false");
		}
		hint.textContent = "";
	}
	/** Reads the fields: marks the first broken one, else takes their pulse, and saves it when `commit`. */
	function tuned(commit) {
		const read = Object.fromEntries([...inputs].map(([key, input]) => [key, input.value === "" ? NaN : Number(input.value)]));
		const fault = pulseFault(read);
		for (const [key, input] of inputs) input.setAttribute("aria-invalid", String(key === fault?.key));
		if (fault === null) {
			hint.textContent = "";
			setPulse(read, commit);
			return;
		}
		if (commit) setPulse(savedPulse, false);
		const { min, max } = PULSE_LIMITS[fault.key];
		hint.textContent = fault.kind === "longerThanGap" ? texts.map.pulse.longerThanGap : `${texts.map.pulse.fields[fault.key].label}: ${texts.map.pulse.range(min, max)}`;
	}
	/** Takes `pulse` for the map when it changed, and saves when `commit`. */
	function setPulse(pulse, commit) {
		const now = host.pulse();
		if (PULSE_KEYS.some((key) => pulse[key] !== now[key])) host.take(pulse);
		if (!commit) return;
		savedPulse = pulse;
		host.save();
	}
	return tuneButton;
}
// src/host/plugin-ui/map/controls.ts
function createControls(host) {
	let settings = host.settings;
	/** The CSS that follows `settings.pulse`, see `pulseCss`. */
	const pulseStyle = el("style", "");
	host.frame.prepend(pulseStyle);
	const fail = el("span", "k-fail");
	fail.setAttribute("role", "alert");
	const change = (next) => {
		settings = next;
		show();
		saveMapControls({
			project: host.project,
			settings,
			fail
		});
	};
	const switchButton = (label, key) => {
		const node = button("k-btn k-switch", () => toggle(key), el("span", "k-sw"), label);
		node.setAttribute("role", "switch");
		return node;
	};
	const switches = {
		horizontal: switchButton(texts.map.horizontal, "horizontal"),
		motion: switchButton(texts.map.motion, "motion")
	};
	/** Shows `settings` in the switches and the frame; "Motion" off stops every animation. */
	function show() {
		switches.horizontal.setAttribute("aria-checked", String(settings.horizontal));
		switches.motion.setAttribute("aria-checked", String(settings.motion));
		host.frame.classList.toggle("k-horizontal", settings.horizontal);
		host.frame.classList.toggle("k-still", !settings.motion);
		pulseStyle.textContent = pulseCss(settings.pulse);
	}
	function toggle(key) {
		change({
			...settings,
			[key]: !settings[key]
		});
		if (key === "horizontal") host.relayout();
	}
	const tune = createTune({
		frame: host.fieldBox,
		pulse: () => settings.pulse,
		take: (pulse) => {
			settings = {
				...settings,
				pulse
			};
			show();
			host.redraw();
		},
		save: () => saveMapControls({
			project: host.project,
			settings,
			fail
		})
	});
	show();
	return {
		settings: () => settings,
		keepLevel: (level) => {
			if (level !== settings.level) change({
				...settings,
				level
			});
		},
		fail,
		buttons: [
			switches.horizontal,
			switches.motion,
			tune,
			...host.reload === null ? [] : refreshControls(host.reload, settings.refreshSeconds, (refreshSeconds) => change({
				...settings,
				refreshSeconds
			}), fail)
		]
	};
}
function refreshControls(reload, seconds, choose, fail) {
	const action = button("k-btn", () => {
		action.disabled = true;
		action.textContent = texts.map.reloading;
		reload().catch((error) => {
			fail.textContent = error instanceof Error ? error.message : String(error);
		}).finally(() => {
			action.disabled = false;
			action.textContent = texts.map.reload;
		});
	}, texts.map.reload);
	const interval = document.createElement("select");
	interval.className = "k-refresh";
	interval.setAttribute("aria-label", texts.map.refreshInterval);
	for (const value of REFRESH_SECONDS) {
		const option = document.createElement("option");
		option.value = String(value);
		option.textContent = value === 0 ? texts.map.refreshOff : texts.map.refreshSeconds(value);
		interval.append(option);
	}
	interval.value = String(seconds);
	interval.addEventListener("change", () => choose(parseRefreshSeconds(Number(interval.value))));
	return [action, interval];
}
/** Keeps `settings` for the project in the host's storage; `fail` says when it did not land. */
function saveMapControls(to) {
	const saved = (reason) => {
		to.fail.textContent = reason === null ? "" : texts.map.saveFailed(reason);
		to.fail.title = to.fail.textContent;
	};
	transport.request(requests.mapSaveSettings, {
		...to.project,
		settings: to.settings
	}).then((answer) => saved(reasonOf(answer)), (_error) => saved(texts.map.requestFailed));
}
/** Why the settings did not land, or null when they did. */
function reasonOf(answer) {
	switch (answer.kind) {
		case "saved": return null;
		case "error": return answer.cause;
		case "no-workspace": {
			const { cause, next } = workspaceMessage(answer.problem);
			return `${cause} ${next}`;
		}
	}
}
// src/host/plugin-ui/map/agents.ts
function createAgentsList(host) {
	const a = texts.map.agents;
	const box = el("section", "k-agents");
	box.setAttribute("aria-label", a.title);
	const list = el("ul", "k-agents-list");
	let expanded = true;
	const toggle = button("k-btn k-agents-toggle", () => {
		expanded = !expanded;
		draw();
	});
	toggle.title = a.hint;
	let last = {
		shown: { kind: "loading" },
		workersFailure: null
	};
	function draw() {
		const { shown, workersFailure } = last;
		toggle.replaceChildren(el("span", "k-twisty", expanded ? "▾" : "▸"), shown.kind === "agents" ? a.count(shown.agents.length) : a.title);
		toggle.setAttribute("aria-expanded", String(expanded));
		const focused = document.activeElement instanceof HTMLElement && list.contains(document.activeElement) ? document.activeElement.dataset.terminal : void 0;
		list.replaceChildren(...expanded ? entries(shown, workersFailure, host) : []);
		if (focused !== void 0) list.querySelector(`[data-terminal="${CSS.escape(focused)}"]`)?.focus();
		box.replaceChildren(toggle, ...expanded ? [list] : []);
		if (box.parentNode !== host.frame) host.frame.append(box);
	}
	const redraw = redrawOnChange(draw);
	return {
		node: box,
		show(shown, workersFailure) {
			last = {
				shown,
				workersFailure
			};
			redraw(last);
		}
	};
}
/** The lines of the open list: the workers' failure, then loading, the agents' failure, the empty note or one entry per agent. */
function entries(shown, workersFailure, host) {
	const a = texts.map.agents;
	const failed = (text) => {
		const line = el("li", "k-agents-note k-agents-fail", text);
		line.setAttribute("role", "alert");
		return line;
	};
	const head = workersFailure === null ? [] : [failed(texts.map.badge.failed(workersFailure))];
	switch (shown.kind) {
		case "loading": return [...head, el("li", "k-agents-note", a.loading)];
		case "error": return [...head, failed(a.failed(shown.cause))];
		case "agents": return [...head, ...shown.agents.length === 0 ? [el("li", "k-agents-note", a.empty)] : shown.agents.map((agent) => el("li", "", entry(agent, host)))];
	}
}
/** One agent: a button that opens the peek, or a plain line when the host names no terminal. */
function entry(agent, host) {
	const a = texts.map.agents;
	const parts = [
		agentLogo(agent.agent, 16),
		el("span", "k-agents-title", agent.title ?? a.untitled),
		el("span", `k-agents-state k-${agent.state}`, texts.map.agentState[agent.state])
	];
	const terminal = agent.terminal;
	if (terminal === null) {
		const line = el("div", "k-agents-entry", ...parts);
		line.title = a.noTerminal;
		return line;
	}
	const node = button("k-agents-entry", () => host.peek({
		...agent,
		terminal
	}, node), ...parts);
	node.dataset.terminal = terminal;
	node.title = texts.map.peek.openHint;
	return node;
}
// src/host/plugin-ui/map/camera.ts
/** A press that moves farther than this pans instead of clicking. */
const DRAG_PX = 4;
/** Two taps on the empty field within this time and distance return it to the rest position. */
const DOUBLE_MS = 500;
const DOUBLE_PX = 10;
/** How far inside the field's edge `follow` brings a point, room for a star and its label. */
const FOLLOW_MARGIN = 80;
/** Wires the camera to `host.canvas`; the listeners live as long as the page. */
function createCamera(host) {
	const { world, canvas } = host;
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	/** The view per level the user panned or zoomed. */
	const views = /* @__PURE__ */ new Map();
	let view = {
		x: 0,
		y: 0,
		k: 1
	};
	let rideEnd = 0;
	function apply(next) {
		view = next;
		world.style.transform = `translate(${next.x}px,${next.y}px) scale(${next.k})`;
		world.style.setProperty("--k-lift", String(signLift(next.k)));
	}
	function stop() {
		clearTimeout(rideEnd);
		world.classList.remove("k-ride");
	}
	function ride(start, end) {
		stop();
		if (reduced.matches) {
			apply(end);
			return;
		}
		if (start !== null) {
			apply(start);
			world.getBoundingClientRect();
		}
		world.classList.add("k-ride");
		apply(end);
		rideEnd = window.setTimeout(() => world.classList.remove("k-ride"), RIDE.ms);
	}
	const target = () => views.get(host.key()) ?? host.rest();
	const touched = (next) => {
		apply(next);
		views.set(host.key(), next);
	};
	listen(host, {
		view: () => view,
		touched,
		stop,
		home: () => {
			views.delete(host.key());
			ride(null, host.rest());
		}
	});
	return {
		apply,
		ride,
		stop,
		target,
		settle: () => {
			if (!views.has(host.key())) apply(host.rest());
		},
		forget: () => {
			views.clear();
			stop();
		},
		follow: (p, panel = {
			width: 0,
			height: 0
		}) => {
			const box = canvas.getBoundingClientRect();
			const cover = {
				...panel,
				y: p.y * view.k + view.y
			};
			const next = reveal(view, p, sightWidth(box.width, cover, FOLLOW_MARGIN), box.height, FOLLOW_MARGIN);
			if (next === view) return;
			views.set(host.key(), next);
			ride(null, next);
		}
	};
}
/**
* Pan with one pointer, pinch with two, zoom with the wheel; a click or Enter on a star activates it,
* a double tap on the empty field calls `home`.
*/
function listen(host, steer) {
	listenPointers(host, steer);
	listenWheel(host.canvas, steer);
	listenKeys(host);
}
/** Where `event` lies on `canvas`. */
function localTo(canvas, event) {
	const box = canvas.getBoundingClientRect();
	return {
		x: event.clientX - box.left,
		y: event.clientY - box.top
	};
}
/** The id of the star a press on `target` hits, or null off the stars. */
function starAt(target) {
	const star = target instanceof Element ? target.closest(".k-star[data-id]") : null;
	return star === null ? null : star.getAttribute("data-id");
}
/** The star a press on `target` hits and whether it hit the star's badge; null off the stars. */
function pressAt(target) {
	const id = starAt(target);
	if (id === null || !(target instanceof Element)) return null;
	return {
		id,
		badge: target.closest(".k-peek") !== null
	};
}
function listenPointers(host, steer) {
	const { canvas } = host;
	const pointers = /* @__PURE__ */ new Map();
	let pressed = null;
	let moved = false;
	const tap = doubleTap(steer.home);
	canvas.addEventListener("pointerdown", (event) => {
		if (event.button !== 0) return;
		steer.stop();
		canvas.setPointerCapture(event.pointerId);
		pointers.set(event.pointerId, localTo(canvas, event));
		if (pointers.size === 1) {
			moved = false;
			pressed = pressAt(event.target);
		} else pressed = null;
	});
	canvas.addEventListener("pointermove", (event) => {
		const last = pointers.get(event.pointerId);
		if (last === void 0) return;
		const now = localTo(canvas, event);
		const v = steer.view();
		if (pointers.size === 1) {
			if (!moved && Math.hypot(now.x - last.x, now.y - last.y) < DRAG_PX) return;
			moved = true;
			pointers.set(event.pointerId, now);
			steer.touched({
				...v,
				x: v.x + now.x - last.x,
				y: v.y + now.y - last.y
			});
			return;
		}
		const other = otherPointer(pointers, event.pointerId);
		pointers.set(event.pointerId, now);
		moved = true;
		const next = pinch(v, last, now, other);
		if (next !== null) steer.touched(next);
	});
	const release = (event) => {
		if (!pointers.delete(event.pointerId)) return;
		if (pointers.size === 0 && !moved && event.type === "pointerup") {
			if (pressed?.badge === true) host.peek(pressed.id);
			else if (pressed !== null) host.activate(pressed.id);
			else tap(localTo(canvas, event), event.timeStamp);
		}
		if (pointers.size === 0) pressed = null;
	};
	canvas.addEventListener("pointerup", release);
	canvas.addEventListener("pointercancel", release);
}
/** Any pointer of `pointers` but `id`; a pinch has two. */
function otherPointer(pointers, id) {
	for (const [other, at] of pointers) if (other !== id) return at;
	throw new Error("map: a pinch found no second pointer; a bug in listenPointers() of src/host/plugin-ui/map/camera.ts, report it");
}
/** The zoom of two fingers, following their distance around their middle; null while they touch one spot. */
function pinch(v, last, now, other) {
	const before = Math.hypot(last.x - other.x, last.y - other.y);
	if (before === 0) return null;
	return zoomAt(v, Math.hypot(now.x - other.x, now.y - other.y) / before, (now.x + other.x) / 2, (now.y + other.y) / 2);
}
/** Takes the taps on the empty field and calls `home` on the second of two close in time and place. */
function doubleTap(home) {
	let lastTap = null;
	return (at, timeStamp) => {
		if (lastTap !== null && timeStamp - lastTap.at < DOUBLE_MS && Math.hypot(at.x - lastTap.x, at.y - lastTap.y) < DOUBLE_PX) {
			lastTap = null;
			home();
		} else lastTap = {
			at: timeStamp,
			...at
		};
	};
}
/** The wheel zooms; a trackpad pinch arrives as a wheel with ctrlKey and smaller steps. */
function listenWheel(canvas, steer) {
	canvas.addEventListener("wheel", (event) => {
		event.preventDefault();
		steer.stop();
		const at = localTo(canvas, event);
		steer.touched(zoomAt(steer.view(), Math.exp(-event.deltaY * (event.ctrlKey ? .01 : .0015)), at.x, at.y));
	}, { passive: false });
}
/** Enter or Space on a star activates it. */
function listenKeys(host) {
	host.canvas.addEventListener("keydown", (event) => {
		const pressed = starAt(event.target);
		if (pressed === null || event.key !== "Enter" && event.key !== " ") return;
		event.preventDefault();
		host.activate(pressed);
	});
}
// src/host/plugin-ui/map/focus.ts
const isStep = (key) => key in STEPS;
/** Wires the stars' keys and pointer to `host.canvas`; the listeners live as long as the page. */
function createStarFocus(host) {
	const { canvas, world } = host;
	/** The star the tab stop rests on; null in a field without stars. */
	let stop = null;
	let points = /* @__PURE__ */ new Map();
	/** The star whose lanes are lit now. */
	let lit = null;
	const starOf = (target) => target instanceof Element ? target.closest(".k-star[data-id]") : null;
	const nodeOf = (id) => world.querySelector(`.k-star[data-id="${CSS.escape(id)}"]`);
	/**
	* Lights the lanes of `id` and shows the labels of the stars at their other ends, and unfolds its
	* own label above every other star; null darkens them.
	*/
	function light(id) {
		if (id === lit) return;
		lit = id;
		for (const node of world.querySelectorAll(".k-near, .k-lit")) node.classList.remove("k-near", "k-lit");
		const front = world.querySelector(".k-front-lit");
		if (front !== null) showInFront(front, id);
		if (id === null) return;
		nodeOf(id)?.classList.add("k-lit");
		for (const lane of world.querySelectorAll(".k-lane")) {
			const other = lane.dataset.from === id ? lane.dataset.to : lane.dataset.to === id ? lane.dataset.from : void 0;
			if (other === void 0) continue;
			lane.classList.add("k-near");
			nodeOf(other)?.classList.add("k-near");
		}
	}
	function move(id) {
		const node = nodeOf(id);
		if (!(node instanceof SVGElement)) throw new Error(`map: the arrow key led to ${id}, which the field does not draw; a bug in stepTo() of src/host/plugin-ui/map/model.ts, report it`);
		if (stop !== null) nodeOf(stop)?.setAttribute("tabindex", "-1");
		stop = id;
		node.setAttribute("tabindex", "0");
		node.focus({ preventScroll: true });
		const p = points.get(id);
		if (p === void 0) throw new Error(`map: the star ${id} has no point in the layout; a bug in layout() of src/host/plugin-ui/map/model.ts, report it`);
		host.follow(p);
	}
	canvas.addEventListener("keydown", (event) => {
		const id = starOf(event.target)?.getAttribute("data-id");
		if (id === void 0 || id === null) return;
		if (event.key === "Escape") {
			event.preventDefault();
			host.escape();
			return;
		}
		if (!isStep(event.key)) return;
		event.preventDefault();
		const next = stepTo(points, id, event.key);
		if (next !== null) move(next);
	});
	host.frame.addEventListener("focusin", (event) => {
		const id = starOf(event.target)?.getAttribute("data-id");
		if (id === void 0 || id === null) return;
		stop = id;
		if (event.target instanceof Element && event.target.matches(":focus-visible")) light(id);
	});
	host.frame.addEventListener("focusout", () => light(null));
	canvas.addEventListener("pointermove", (event) => {
		if (event.movementX === 0 && event.movementY === 0) return;
		light(starOf(event.target)?.getAttribute("data-id") ?? null);
	});
	canvas.addEventListener("pointerleave", () => light(null));
	return {
		held: () => document.activeElement !== null && world.contains(document.activeElement),
		prefer: (id) => {
			stop = id;
		},
		drawn: (next, fallback, refocus) => {
			points = next;
			lit = null;
			if (stop === null || !points.has(stop)) stop = fallback;
			if (stop === null) return;
			const node = nodeOf(stop);
			if (!(node instanceof SVGElement)) throw new Error(`map: the tab stop ${stop} has no star in the field drawn; a bug in drawField() of src/host/plugin-ui/map/map.ts, report it`);
			node.setAttribute("tabindex", "0");
			if (refocus) node.focus({ preventScroll: true });
		}
	};
}
// src/host/plugin-ui/map/head.ts
function drawHead(parts, f, view) {
	const levels = levelChain(view.items, view.level);
	const parentLevel = levels.at(-2) ?? null;
	view.showPath(mapPath(levels, view), view.level === null ? null : () => view.go(parentLevel));
	parts.head.replaceChildren(el("div", "k-head-notes", ...liveFail(view.failure), view.controls.fail), el("div", "k-actions", reviewsButton(view), composeRunButton(view), ...view.controls.buttons));
	parts.title.replaceChildren(el("span", "k-eyebrow", texts.map.kinds[f.kind]), el("span", "k-name-big", f.title), el("span", "k-caption", f.total === 0 ? texts.map.empty : f.reached ? texts.map.reached(f.total) : texts.map.caption(f.done, f.total, f.next)));
	parts.canvas.setAttribute("aria-label", texts.map.field(f.title));
}
/** An agent the worker cannot place may leave its logo at a stale star; the head says why. */
function liveFail(failure) {
	if (failure === null) return [];
	const node = el("span", "k-fail", failure);
	node.title = failure;
	return [node];
}
/** "◎ n reviews open", which walks the stars that await their review; none while none does. */
function reviewsButton(view) {
	if (view.reviews === 0) return el("span", "");
	const node = button("k-btn k-reviews", view.nextReview, texts.map.reviewsOpen(view.reviews));
	node.title = texts.map.reviewsHint;
	return node;
}
/** "Compose run" on a cut feature, which composes a run of its stories. */
function composeRunButton(view) {
	if (view.composeRun === null) return el("span", "");
	const node = button("k-btn k-primary", view.composeRun, texts.compose.open);
	node.title = texts.map.composeRunHint;
	return node;
}
function mapPath(levels, view) {
	return [{
		label: view.project,
		open: () => view.go(null)
	}, ...levels.slice(1).map((level) => {
		const item = view.items.find((entry) => entry.id === level);
		if (item === void 0) throw new Error(`map: level ${level} is missing from the items draw() kept; report a bug in src/host/plugin-ui/map/head.ts`);
		return {
			label: item.title,
			open: () => view.go(level)
		};
	})];
}
// src/host/plugin-ui/map/live.ts
/** How long the map rests after an answer; agents report their states far more often. */
const LIVE_REST_MS = 2e3;
/** Brings the terminal to the front in the host; why it did not, or null when it did. */
async function focusTerminal(terminal) {
	let answer;
	try {
		answer = await transport.request(requests.terminalFocus, { terminal });
	} catch {
		return texts.map.requestFailed;
	}
	switch (answer.kind) {
		case "focused": return null;
		case "not-focused": return texts.map.node.terminalNotFocused;
		case "error": return answer.cause;
	}
}
/**
* Asks `work.live` and `sessions.list` for `project` and again after changes, at most once per
* rest and only while the editor is on screen; `changed` hears each new pair of answers.
*/
function followLive(project, changed) {
	let current = null;
	let sessions = null;
	let stopped = false;
	async function ask(method, read) {
		try {
			return read(await transport.request(method, project)) ?? {
				kind: "failed",
				cause: texts.map.unknownAnswer(method)
			};
		} catch {
			return {
				kind: "failed",
				cause: texts.map.requestFailed
			};
		}
	}
	const reloads = paced(async () => {
		if (stopped) return;
		[current, sessions] = await Promise.all([ask(requests.workLive, readLiveWork), ask(startRequests.sessionsList, readSessions$1)]);
		if (!stopped) changed();
	}, LIVE_REST_MS, seen);
	const heard = () => reloads.ask();
	/** The worker tells every editor about every project. */
	const heardOfProject = (payload) => {
		if (payload.project === project.project) heard();
	};
	const subscriptions = [
		transport.on(events.agentStateChanged, heard),
		transport.on(events.focusChanged, heard),
		transport.on(sessionsChanged, heardOfProject),
		transport.on(events.workChanged, heardOfProject)
	];
	document.addEventListener("visibilitychange", heard);
	reloads.now();
	return {
		current: () => current,
		sessions: () => sessions,
		stop: () => {
			stopped = true;
			for (const subscription of subscriptions) subscription.dispose();
			document.removeEventListener("visibilitychange", heard);
		}
	};
}
// src/host/plugin-ui/capabilities.ts
let asked = null;
/** Reveals the control when the host confirms that it can navigate. */
function showWithNavigation(control) {
	control.hidden = true;
	asked ??= ask$2();
	asked.then(({ navigation }) => {
		control.hidden = !navigation;
	}, (error) => console.error(`${requests.hostCapabilities}: ${messageOf(error)}`));
}
async function ask$2() {
	return readCapabilities(await transport.request(requests.hostCapabilities, {}));
}
function readCapabilities(answer) {
	if (typeof answer === "object" && answer !== null && "navigation" in answer && "status" in answer && typeof answer.navigation === "boolean" && typeof answer.status === "boolean") return {
		navigation: answer.navigation,
		status: answer.status
	};
	throw new Error(`${requests.hostCapabilities} answered ${JSON.stringify(answer)}, not {"navigation": boolean, "status": boolean}; the host's facade and this editor disagree, restart the host.`);
}
// src/host/plugin-ui/step-setups.ts
/** An explicit null offers no levels. Keep free text for agents with mixed capabilities. */
function effortsFor(offer, model) {
	const byModel = offer.effortsByModel;
	const id = model?.trim();
	if (!byModel || !id || !Object.hasOwn(byModel, id)) return offer.efforts;
	return byModel[id] ?? [];
}
/**
* The row of `own`, the coordinator or a step: the agent the user picked stands over its own, and
* what the user typed over its own model and effort.
*/
function agentRow$1(own, offers, typed, picked) {
	const agent = picked ?? own.agent;
	const offer = offers.find((candidate) => candidate.agent === agent);
	const kept = agent === own.agent ? own : {
		model: null,
		effort: null
	};
	const model = typed?.model ?? kept.model ?? "";
	return {
		id: own.id,
		agent,
		model,
		effort: typed?.effort ?? kept.effort ?? "",
		models: offer?.models ?? [],
		efforts: offer === void 0 ? [] : effortsFor(offer, model),
		offer
	};
}
/** The row of `step`: what the user typed stands over the step's own model and effort. */
function setupRow$1(step, offers, typed, picked) {
	return {
		...agentRow$1(step, offers, typed, picked),
		kind: step.kind
	};
}
/** The text of a field as a setup holds it: null for an empty field. */
function fieldValue(typed) {
	const value = typed.trim();
	return value === "" ? null : value;
}
/** The id of the first row with an effort but no model, which the runner refuses; null when none. */
function effortWithoutModel$1(rows) {
	return rows.find((row) => fieldValue(row.effort) !== null && fieldValue(row.model) === null)?.id ?? null;
}
/** The agent, model and effort of each row that differ from its step's own, by step id. */
function changedSetups(own, rows) {
	return Object.fromEntries(rows.flatMap((row) => {
		const step = own.find((candidate) => candidate.id === row.id);
		if (step === void 0) throw new Error(`step-setups: row ${row.id} has no step among ${own.map((s) => s.id).join(", ")}; a bug in the dialog, report it`);
		const setup = changedSetup(step, row);
		return setup === null ? [] : [[row.id, setup]];
	}));
}
/** The agent, model and effort of `row` when any of them differs from `own`; null when none does. */
function changedSetup(own, row) {
	const setup = {
		agent: row.agent,
		model: fieldValue(row.model),
		effort: fieldValue(row.effort)
	};
	return own.agent === setup.agent && own.model === setup.model && own.effort === setup.effort ? null : setup;
}
// src/host/plugin-ui/runs/compose-model.ts
/** The pipeline a run follows unless another one is picked. */
const preferred = (pipelines) => pipelines.includes("default") ? "default" : pipelines[0] ?? "default";
function offeredIds(offered) {
	return new Set(offered.filter((item) => item.type !== "feature").map((item) => item.id));
}
/**
* The page as it opens: the last start, as far as it is still offered, in a new worktree, not
* parallel.
* `dropped` names the ids of the last start that are gone.
*/
function prefill(last, offered, pipelines) {
	const fresh = {
		ids: [],
		off: {},
		max: "",
		setups: {},
		pipeline: preferred(pipelines),
		worktree: true,
		parallel: false
	};
	if (last === null) return {
		compose: fresh,
		dropped: []
	};
	const open = offeredIds(offered);
	const ids = last.items.filter((id) => open.has(id));
	return {
		compose: {
			...fresh,
			ids,
			off: Object.fromEntries(Object.entries(last.only).map(([step, only]) => [step, ids.filter((id) => !only.includes(id))])),
			max: last.max === null ? "" : String(last.max),
			pipeline: pipelines.includes(last.pipeline) ? last.pipeline : fresh.pipeline
		},
		dropped: last.items.filter((id) => !open.has(id))
	};
}
/**
* The compose for `ids`, such as a feature's stories: the open ones chosen with every step, in
* the order of `ids`, along the last run's pipeline while it still exists; no cap.
*/
function prefillChosen(ids, last, offered, pipelines) {
	return prefill({
		items: ids,
		pipeline: last === null ? preferred(pipelines) : last.pipeline,
		only: {},
		max: null
	}, offered, pipelines).compose;
}
/**
* The unfinished run `kept`, as far as its items are still offered. A pipeline that is gone gives
* way to the preferred one, and the steps left out and the setups typed for it go with it.
* `dropped` names the ids that are gone.
*/
function resume(kept, offered, pipelines) {
	const open = offeredIds(offered);
	const ids = kept.ids.filter((id) => open.has(id));
	return {
		compose: pipelines.includes(kept.pipeline) ? {
			...kept,
			ids,
			off: Object.fromEntries(Object.entries(kept.off).map(([step, off]) => [step, off.filter((id) => open.has(id))]))
		} : {
			...kept,
			ids,
			off: {},
			setups: {},
			pipeline: preferred(pipelines)
		},
		dropped: kept.ids.filter((id) => !open.has(id))
	};
}
/**
* The compose for `ids`, such as a feature's stories, while the run `kept` is unfinished: they join
* its selection, so nothing the user chose is lost. A kept run that still is what the page opens
* with holds no choice of the user and gives way.
*/
function joinChosen(ids, kept, last, offered, pipelines) {
	const { compose, dropped } = resume(kept, offered, pipelines);
	if (sameRun(compose, prefill(last, offered, pipelines).compose)) return {
		compose: prefillChosen(ids, last, offered, pipelines),
		dropped: []
	};
	const open = offeredIds(offered);
	return {
		compose: ids.filter((id) => open.has(id) && !compose.ids.includes(id)).reduce(toggle, compose),
		dropped
	};
}
/** Compares field by field: a run read back from the memory may hold its fields in another order. */
function sameRun(a, b) {
	return Object.keys(a).every((field) => JSON.stringify(a[field]) === JSON.stringify(b[field]));
}
/** A click on an offer: it goes to the end of the selection with every step, or leaves it when it was chosen. */
function toggle(compose, id) {
	const off = Object.fromEntries(Object.entries(compose.off).map(([step, ids]) => [step, ids.filter((i) => i !== id)]));
	if (!compose.ids.includes(id)) return {
		...compose,
		ids: [...compose.ids, id],
		off
	};
	return {
		...compose,
		ids: compose.ids.filter((i) => i !== id),
		off
	};
}
/**
* A click on an offer that stands for `ids`, the stories and bugs of a feature: while one is not
* chosen, the missing ones go to the end in their order with every step; else all leave.
*/
function toggleOffer(compose, ids) {
	const missing = ids.filter((id) => !compose.ids.includes(id));
	return (missing.length > 0 ? missing : ids).reduce(toggle, compose);
}
/** Model and effort of a step typed for this run. */
function typeSetup$1(compose, step, setup) {
	return {
		...compose,
		setups: {
			...compose.setups,
			[step]: setup
		}
	};
}
/** A click on the chip of `step` in the row of `id`. */
function toggleStep(compose, step, id) {
	const now = compose.off[step] ?? [];
	const next = now.includes(id) ? now.filter((i) => i !== id) : [...now, id];
	return {
		...compose,
		off: {
			...compose.off,
			[step]: next
		}
	};
}
/**
* The button above the list that stands for `steps`: on for every chosen id while one lacks one
* of them, else off for all.
*/
function toggleStepsAll(compose, steps) {
	const off = steps.some((step) => compose.ids.some((id) => (compose.off[step] ?? []).includes(id))) ? [] : compose.ids;
	return {
		...compose,
		off: {
			...compose.off,
			...Object.fromEntries(steps.map((step) => [step, [...off]]))
		}
	};
}
/** Whether the chosen `id` gets the step; the first one holds for every id. */
function gets(compose, step, id) {
	return step.first || !(compose.off[step.id] ?? []).includes(id);
}
/**
* Puts the id at index `from` to index `to`; the ones between shift by one. A `to` outside the
* list stops at its end, so an arrow key at the first or last place changes nothing.
*/
function move(ids, from, to) {
	const id = ids[from];
	if (id === void 0) throw new Error(`compose-model move: no id at index ${from} of ${ids.length}`);
	const next = ids.filter((_, index) => index !== from);
	next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
	return next;
}
/** The cap as typed: a whole number from 1, null when the field is empty, `invalid` else. */
function capOf(text) {
	const trimmed = text.trim();
	if (trimmed === "") return null;
	return /^[1-9][0-9]*$/.test(trimmed) ? Number(trimmed) : "invalid";
}
/** The chosen ids the run takes: all, or the first ones up to the cap; all while the cap is invalid. */
function takenIds({ ids, max }) {
	const cap = capOf(max);
	return cap === null || cap === "invalid" ? ids : ids.slice(0, cap);
}
/**
* What `runs.start` gets for the steps of the chosen pipeline and the setups that differ from the
* steps' own; null while the cap is no whole number from 1. A step every chosen id gets stays out
* of `only`.
*/
function startRequest(compose, steps, setups) {
	const max = capOf(compose.max);
	if (max === "invalid") return null;
	const only = {};
	for (const step of steps.filter((step) => !step.first)) {
		const subset = compose.ids.filter((id) => gets(compose, step, id));
		if (subset.length < compose.ids.length) only[step.id] = subset;
	}
	return {
		items: compose.ids,
		pipeline: compose.pipeline,
		worktree: compose.worktree,
		coordinator: null,
		parallel: compose.worktree && compose.parallel,
		max,
		only,
		setups
	};
}
const isUnit$1 = (item) => item.type === "story" || item.type === "bug";
const byId$1 = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
/** The earliest due first, todos without one last. */
const byDue$1 = (a, b) => a.due === b.due ? byId$1(a, b) : a.due === null ? 1 : b.due === null || a.due < b.due ? -1 : 1;
function markOf$1(item, texts) {
	const c = texts.compose;
	if (item.blocked) return {
		text: c.blocked,
		tone: "quiet"
	};
	if (item.type === "bug") return {
		text: c.bug,
		tone: "danger"
	};
	if (item.due !== null) return {
		text: c.due(item.due),
		tone: "accent"
	};
	return null;
}
/** Whether the search `query`, lower case and trimmed, finds the item by title or id; an empty one finds all. */
const finds = (item, query) => query === "" || `${item.title}\n${item.id}`.toLowerCase().includes(query);
function single(item, chosen, kind, texts) {
	return {
		id: item.id,
		title: item.title,
		mark: markOf$1(item, texts),
		ids: [item.id],
		chosen: chosen.includes(item.id) ? "all" : "none",
		kind
	};
}
function parent(item, members, chosen, texts) {
	const n = members.filter((id) => chosen.includes(id)).length;
	const state = n === 0 ? "none" : n === members.length ? "all" : "some";
	const mark = state === "some" ? {
		text: texts.compose.someChosen(n, members.length),
		tone: "quiet"
	} : null;
	return {
		id: item.id,
		title: item.title,
		mark,
		ids: members,
		chosen: state,
		kind: "parent"
	};
}
/**
* The stories and bugs as a tree: a feature with offered stories or bugs heads them, any other one
* stands alone, all heads by id. A feature the search finds shows all of its own; a story or bug
* it finds shows its feature with it.
*/
function unitTree(items, chosen, query, texts) {
	const units = items.filter(isUnit$1).sort(byId$1);
	const below = (feature) => units.filter((unit) => unit.parent === feature.id);
	const features = items.filter((item) => item.type === "feature" && below(item).length > 0);
	return [...features, ...units.filter((unit) => !features.some((f) => f.id === unit.parent))].sort(byId$1).flatMap((head) => {
		if (isUnit$1(head)) return finds(head, query) ? [single(head, chosen, "single", texts)] : [];
		const own = below(head);
		const shown = finds(head, query) ? own : own.filter((unit) => finds(unit, query));
		if (shown.length === 0) return [];
		return [parent(head, shown.map((unit) => unit.id), chosen, texts), ...shown.map((unit) => single(unit, chosen, "child", texts))];
	});
}
/** The groups of the offer in their order, with the search applied, and why none shows. */
function offerView({ items, compose, query: rawQuery }, texts) {
	const c = texts.compose;
	const query = rawQuery.trim().toLowerCase();
	const flat = (type, order) => items.filter((item) => item.type === type && finds(item, query)).sort(order).map((item) => single(item, compose.ids, "single", texts));
	const groups = [
		{
			name: c.tasks,
			offers: unitTree(items, compose.ids, query, texts)
		},
		{
			name: c.debts,
			offers: flat("debt", byId$1)
		},
		{
			name: c.todos,
			offers: flat("todo", byDue$1)
		}
	].filter((group) => group.offers.length > 0).map((group) => ({
		...group,
		count: group.offers.filter((offer) => offer.kind !== "parent").length
	}));
	if (groups.length > 0) return {
		groups,
		offerNote: null
	};
	return {
		groups,
		offerNote: query === "" ? {
			text: c.noOffers,
			clear: false
		} : {
			text: c.noHits(rawQuery.trim()),
			clear: true
		}
	};
}
function obstacleText(obstacle, texts) {
	const o = texts.compose.obstacle;
	switch (obstacle.kind) {
		case "closed": return o.closed;
		case "delivery": return o.delivery(texts.map.deliveries[obstacle.delivery]);
		case "blocked": return o.blocked(obstacle.by);
		case "disposition": return o.disposition(obstacle.disposition);
		case "outside": return o.outside;
	}
}
function findingText(finding, texts) {
	const f = texts.compose.finding;
	switch (finding.rule) {
		case "unknown-step": return f[finding.rule](finding.step);
		case "wrong-kind": return f[finding.rule](finding.step, finding.kind, finding.place);
		case "unknown-dep": return f[finding.rule](finding.step, finding.dep);
		case "duplicate-step":
		case "round-step-id": return f[finding.rule](finding.step);
		case "dep-cycle": return f[finding.rule](finding.steps);
		case "missing-pipeline": return f[finding.rule]();
	}
}
function picksView(input, texts) {
	const { items, compose, steps, checks } = input;
	const titles = new Map(items.map((item) => [item.id, item.title]));
	const taken = new Set(takenIds(compose));
	return compose.ids.map((id, index) => {
		const title = titles.get(id);
		if (title === void 0) throw new Error(`compose-model: chosen id ${id} is not in the offer of runs.offer; a bug in the page, report it`);
		const obstacle = checks?.kind === "checks" ? checks.items.find((check) => check.id === id)?.obstacle : null;
		const chips = (steps ?? []).filter((step) => !step.first).map((step) => ({
			step: step.id,
			on: gets(compose, step, id)
		}));
		const skipped = chips.filter((chip) => !chip.on).map((chip) => chip.step);
		const mark = !taken.has(id) ? texts.compose.beyondCap : skipped.length === 0 ? null : texts.compose.without(skipped);
		const why = obstacle ? obstacleText(obstacle, texts) : null;
		return {
			pos: index + 1,
			id,
			title,
			chips,
			mark,
			why
		};
	});
}
/** How many of `ids` get every one of the steps. */
function reachOf(compose, steps, ids) {
	return ids.filter((id) => steps.every((step) => gets(compose, step, id))).length;
}
/** One button per step after the first. */
function stepButtons(compose, steps, texts) {
	const c = texts.compose;
	const total = compose.ids.length;
	return steps.filter((step) => !step.first).map((step) => {
		const n = reachOf(compose, [step], compose.ids);
		const all = n === total;
		return {
			key: `step:${step.id}`,
			steps: [step.id],
			all,
			label: all ? c.stepAll(step.id) : c.stepSome(step.id, n, total),
			action: c.stepAllLabel(step.id, all)
		};
	});
}
/** The pipeline first, then every id the run takes. */
function rowsOf(checks, pipeline, texts) {
	const c = texts.compose;
	const checked = checks.pipeline;
	return [...checked.kind === "ok" ? [{
		label: c.pipelineValid(pipeline),
		ok: true,
		reason: null
	}] : checked.kind === "error" ? [{
		label: c.pipelineBroken(pipeline),
		ok: false,
		reason: checked.cause
	}] : checked.findings.map((finding) => ({
		label: `${c.pipelineBroken(pipeline)} · ${finding.file}`,
		ok: false,
		reason: findingText(finding, texts)
	})), ...checks.items.map(({ id, obstacle }) => obstacle === null ? {
		label: c.canRun(id),
		ok: true,
		reason: null
	} : {
		label: c.cannotRun(id),
		ok: false,
		reason: `${obstacleText(obstacle, texts)} ${c.obstacleNext[obstacle.kind]}`.trim()
	})];
}
/** Nothing to check while nothing is chosen; else the check's answer. */
function preView(input, texts) {
	const { compose, checks } = input;
	if (checks === null) return compose.ids.length === 0 ? { kind: "none" } : { kind: "checking" };
	if (checks.kind === "error") return {
		kind: "bad",
		text: checks.cause
	};
	const rows = rowsOf(checks, compose.pipeline, texts);
	const missing = rows.filter((row) => !row.ok);
	if (compose.ids.length === 0 && missing.length === 0) return { kind: "none" };
	const met = rows.filter((row) => row.ok);
	const c = texts.compose;
	return {
		kind: "list",
		missing,
		met,
		metText: met.length === 0 ? null : missing.length === 0 ? c.preMet(met.length) : c.preMoreMet(met.length)
	};
}
/** The first reason that holds the start, and whether it blocks; only a passed check lets it go. */
function lockOf({ compose, checks }, pre, setups, texts) {
	const c = texts.compose;
	const holds = (reason) => ({
		reason,
		blocks: false
	});
	const blocks = (reason) => ({
		reason,
		blocks: true
	});
	if (capOf(compose.max) === "invalid") return holds(c.numberInvalid);
	const loose = effortWithoutModel$1(setups);
	if (loose !== null) return holds(c.setupEffort(loose));
	if (compose.ids.length === 0) return holds(c.noPicks);
	if (checks === null) return holds(c.checking);
	if (checks.kind === "error") return blocks(c.checkFailed);
	const missing = pre.kind === "list" ? pre.missing.length : 0;
	return missing > 0 ? blocks(c.missing(missing)) : {
		reason: null,
		blocks: false
	};
}
/** What the page shows. Every way the check is not passed locks the start; `runs.start` checks again. */
function composeView(input, texts) {
	const c = texts.compose;
	const { compose, steps, fix } = input;
	const own = steps === null || fix === null ? [] : [...steps, fix];
	const setups = setupRows(input);
	const changed = changedSetups(own, setups);
	const request = steps === null ? null : startRequest(compose, steps, changed);
	const taken = takenIds(compose);
	const pre = preView(input, texts);
	const { reason, blocks: footBad } = lockOf(input, pre, setups, texts);
	const counts = taken.length === 0 ? null : c.counts(taken.length, (steps ?? []).map((step) => [step.id, reachOf(compose, [step], taken)]));
	const max = compose.max.trim();
	return {
		...offerView(input, texts),
		dropped: input.dropped.length === 0 ? null : {
			text: c.dropped(input.dropped.length),
			ids: input.dropped
		},
		picks: picksView(input, texts),
		stepButtons: steps === null ? [] : stepButtons(compose, steps, texts),
		steps: (steps ?? []).map((step) => step.id),
		setups,
		tags: [...max === "" ? [] : [c.tagMax(max)], ...Object.entries(changed).map(([step, setup]) => c.tagSetup(step, setup.model ?? "", setup.effort ?? ""))],
		request,
		pre,
		foot: [reason, counts].filter((part) => part !== null).join(" "),
		footBad,
		canStart: request !== null && reason === null
	};
}
/** The steps, then the fix step, with what the user typed over their own model and effort. */
function setupRows({ steps, fix, offers, compose }) {
	if (steps === null || fix === null) return [];
	return [...steps, {
		...fix,
		kind: "fix"
	}].map((step) => setupRow$1(step, offers, compose.setups[step.id]));
}
// src/host/plugin-ui/start/model.ts
/** Why a start at the item is a talk with the user; null when an agent can work it. */
function talkReasonOf({ disposition, maturity }) {
	if (disposition === "ready-for-human" || disposition === "needs-info" || disposition === "needs-triage") return disposition;
	return maturity === "raw" ? "raw" : null;
}
/** The row id of the pipeline's coordinator among its steps; no step file is named so. */
const COORDINATOR = "@coordinator";
const EMPTY_DRAFT = {
	mode: null,
	pipeline: null,
	steps: {},
	roles: {},
	setups: {},
	worktree: null,
	agent: null,
	model: null,
	effort: null,
	template: null,
	prompt: null
};
/** Another agent: model and effort belonged to the old one and follow the new one's defaults. */
function pickAgent(draft, agent) {
	return {
		...draft,
		agent,
		model: null,
		effort: null
	};
}
/** Another pipeline: the steps, agents and setups belonged to the old one. */
function pickPipeline(draft, pipeline) {
	return {
		...draft,
		pipeline,
		steps: {},
		roles: {},
		setups: {}
	};
}
/**
* Another agent for a step or `COORDINATOR` in this run: what was typed belonged to the old one, so
* model and effort follow the new one's.
*/
function pickRoleAgent(draft, role, agent) {
	const { [role]: _typed, ...setups } = draft.setups;
	return {
		...draft,
		roles: {
			...draft.roles,
			[role]: agent
		},
		setups
	};
}
/** A step turned on or off for the run. */
function pickStep(draft, step, on) {
	return {
		...draft,
		steps: {
			...draft.steps,
			[step]: on
		}
	};
}
/** Model and effort of a step or `COORDINATOR` typed for the run. */
function typeSetup(draft, step, setup) {
	return {
		...draft,
		setups: {
			...draft.setups,
			[step]: setup
		}
	};
}
/** Another template: the prompt is filled from it anew, what was typed goes. */
function pickTemplate(draft, template) {
	return {
		...draft,
		template,
		prompt: null
	};
}
/** A talk supplies both lists at once, with no pipelines or templates to choose. */
function talkLists(answer) {
	if (answer.kind === "error") return {
		pipelines: answer,
		settings: answer
	};
	return {
		pipelines: {
			kind: "pipelines",
			pipelines: [],
			agents: answer.agents
		},
		settings: {
			kind: "settings",
			defaults: answer.defaults,
			steps: {
				kind: "prompts",
				prompts: []
			}
		}
	};
}
function startView(input, texts) {
	const { target, draft, last, lists } = input;
	const modes = target.talk === null ? ["single", "pipeline"] : [];
	const mode = target.talk === null ? draft.mode ?? "pipeline" : "talk";
	const pipeline = pipelineView(lists.pipelines, draft.pipeline ?? last?.pipeline ?? null, target, draft);
	const worktree = draft.worktree ?? last?.worktree ?? true;
	const session = sessionView(input, texts);
	const checkFor = mode === "pipeline" && pipeline.kind === "ok" ? pipeline.chosen.name : null;
	const checks = checkView(input, checkFor, pipeline.kind === "ok" && pipeline.steps.some((step) => step.on === true && step.kind === "build"), texts);
	const lock = mode === "pipeline" ? pipelineLock(pipeline, checks, texts) : sessionLock(session, input, texts);
	const view = {
		modes,
		mode,
		pipeline,
		worktree: mode !== "talk" && worktree,
		...session,
		checks,
		checkFor,
		lock
	};
	return {
		...view,
		start: lock === null ? callOf(target, view) : null,
		choice: {
			pipeline: pipeline.kind === "ok" ? pipeline.chosen.name : last?.pipeline ?? "default",
			worktree,
			agent: session.agents.kind === "ok" ? session.agents.chosen : last?.agent ?? null,
			model: session.model,
			effort: session.effort,
			template: session.template ?? last?.template ?? null
		}
	};
}
/** The chosen pipeline: the one asked for, else `default`, else the first. */
function pipelineView(answer, wanted, target, draft) {
	if (answer === null) return { kind: "loading" };
	if (answer.kind === "error") return answer;
	const named = (name) => answer.pipelines.find((pipeline) => pipeline.name === name);
	const chosen = named(wanted) ?? named("default") ?? answer.pipelines[0];
	if (chosen === void 0) return { kind: "empty" };
	const offers = answer.agents.kind === "agents" ? answer.agents.agents : [];
	return {
		kind: "ok",
		names: answer.pipelines.map((pipeline) => pipeline.name),
		chosen,
		agents: offers.map((offer) => offer.agent),
		coordinator: chosen.usable === null ? null : agentRow$1({
			id: COORDINATOR,
			...chosen.usable.coordinator
		}, offers, draft.setups[COORDINATOR], draft.roles[COORDINATOR]),
		steps: stepRows(chosen, offers, target, draft)
	};
}
/**
* The steps of the pipeline, then its fix step. A built entry starts without the build steps, any
* other with every step; what the user picked and typed stands over the step's own setup.
*/
function stepRows({ usable }, offers, target, draft) {
	if (usable === null) return [];
	const row = (step, on) => ({
		...setupRow$1(step, offers, draft.setups[step.id], draft.roles[step.id]),
		on
	});
	return [...usable.steps.map((step) => row(step, draft.steps[step.id] ?? !(target.built && step.kind === "build"))), ...usable.fix === null ? [] : [row(usable.fix, null)]];
}
function sessionView(input, texts) {
	const { draft, last, lists } = input;
	const settings = lists.settings?.kind === "settings" ? lists.settings : null;
	const defaults = settings?.defaults.kind === "defaults" ? settings.defaults : null;
	const agents = agentsView(lists.pipelines, [
		draft.agent,
		last?.agent,
		defaults?.agent
	]);
	const chosen = agents.kind === "ok" ? agents.chosen : null;
	const remembered = last !== null && last.agent === chosen ? last : null;
	const preset = chosen === null ? void 0 : defaults?.byAgent[chosen];
	const model = draft.model ?? remembered?.model ?? preset?.model ?? "";
	const effort = draft.effort ?? remembered?.effort ?? preset?.effort ?? "";
	const fields = {
		agents,
		efforts: agents.kind === "ok" ? effortsFor(agents.offer, model) : [],
		model,
		effort,
		settingsFault: faultOf(input)
	};
	const { talk, id } = input.target;
	if (talk !== null) {
		const prompt = defaults === null ? "" : defaults.talkPrompts[talk] ?? texts.start.talkPrompts[talk](id);
		return {
			...fields,
			settingsFault: lists.settings?.kind === "error" ? lists.settings.cause : fields.settingsFault,
			templatesFailure: null,
			templatesLoading: false,
			templates: [],
			template: null,
			prompt: draft.prompt ?? prompt
		};
	}
	const templates = templatesOf(settings, texts);
	const offered = (key) => templates.find((template) => template.key === key);
	const template = offered(draft.template) ?? offered(last?.template) ?? templates[0];
	return {
		...fields,
		templatesFailure: failureOf(lists.settings),
		templatesLoading: lists.settings === null,
		templates,
		template: template?.key ?? null,
		prompt: draft.prompt ?? template?.text ?? ""
	};
}
/** The chosen agent among the installed ones: the first wanted one that is installed, else the first. */
function agentsView(answer, wanted) {
	if (answer === null) return { kind: "loading" };
	if (answer.kind === "error") return answer;
	if (answer.agents.kind === "error") return answer.agents;
	const offers = answer.agents.agents;
	const offer = wanted.map((agent) => offers.find((choice) => choice.agent === agent)).find((choice) => choice !== void 0) ?? offers[0];
	return offer === void 0 ? { kind: "none" } : {
		kind: "ok",
		agents: offers.map((choice) => choice.agent),
		chosen: offer.agent,
		offer
	};
}
/** The prompt of the setting first, then the brief of every pipeline step; each text once. */
function templatesOf(settings, texts) {
	if (settings === null) return [];
	const t = texts.start;
	const { defaults, steps } = settings;
	const set = defaults.kind === "defaults" && defaults.prompt !== null ? [{
		key: "setting",
		label: t.templateSetting,
		text: defaults.prompt
	}] : [];
	const briefs = steps.kind === "prompts" ? steps.prompts.map(({ pipeline, step, prompt }) => ({
		key: `${pipeline}/${step}`,
		label: t.templateStep(step, pipeline),
		text: prompt
	})) : [];
	return [...set, ...briefs].filter((template, index, all) => all.findIndex((other) => other.text === template.text) === index);
}
function faultOf({ lists, faultText }) {
	return lists.settings?.kind === "settings" && lists.settings.defaults.kind === "setting" ? faultText(lists.settings.defaults.fault) : null;
}
function failureOf(settings) {
	if (settings === null) return null;
	if (settings.kind === "error") return settings.cause;
	return settings.steps.kind === "error" ? settings.steps.cause : null;
}
/**
* The start conditions of the run over the item along the pipeline; `builds`: the run takes a
* build step, else it checks a build that must be there.
*/
function checkView({ checks, target }, pipeline, builds, texts) {
	if (pipeline === null) return { kind: "none" };
	if (checks === null || checks.pipeline !== pipeline) return { kind: "checking" };
	const { answer } = checks;
	if (answer.kind === "error") return answer;
	const conditions = [...pipelineConditions(pipeline, answer.pipeline, texts), ...answer.items.map(({ id, obstacle }) => itemCondition(id, obstacle, {
		builds,
		built: target.built
	}, texts))];
	const missing = conditions.filter((condition) => condition !== null);
	return {
		kind: "list",
		missing,
		met: conditions.length - missing.length
	};
}
/** One entry per condition of the pipeline: null when it is met. */
function pipelineConditions(name, checked, texts) {
	const label = texts.compose.pipelineBroken(name);
	switch (checked.kind) {
		case "error": return [{
			label,
			reason: checked.cause
		}];
		case "findings": return checked.findings.map((finding) => ({
			label: `${label} · ${finding.file}`,
			reason: findingText(finding, texts)
		}));
		case "ok": return [null];
	}
}
function itemCondition(id, obstacle, { builds, built }, texts) {
	if (obstacle === null) return builds ? null : notBuiltYet(id, texts);
	const label = texts.compose.cannotRun(id);
	if (obstacle.kind === "blocked") return {
		label,
		reason: texts.start.blocked(obstacle.by)
	};
	if (builds || obstacle.kind !== "delivery") {
		if (!builds && built && obstacle.kind === "closed") return null;
		return {
			label,
			reason: obstacleText(obstacle, texts)
		};
	}
	if (obstacle.delivery === "built") return null;
	return {
		label,
		reason: texts.start.notBuilt(texts.map.deliveries[obstacle.delivery])
	};
}
/** An entry the start check lets through is open; without a build step it would have nothing to check. */
function notBuiltYet(id, texts) {
	return {
		label: texts.compose.cannotRun(id),
		reason: texts.start.notBuilt(texts.map.deliveries.open)
	};
}
function pipelineLock(pipeline, checks, texts) {
	const t = texts.start;
	if (pipeline.kind === "loading") return t.lockPipelinesLoading;
	if (pipeline.kind === "empty") return t.pipelinesEmpty;
	if (pipeline.kind === "error") return t.lockPipelinesFailed;
	const { steps } = pipeline;
	if (steps.length > 0 && !steps.some((step) => step.on === true)) return t.lockNoStep;
	const loose = effortWithoutModel$1([...pipeline.coordinator === null ? [] : [pipeline.coordinator], ...steps.filter((step) => step.on !== false)]);
	if (loose !== null) return t.lockStepEffort(loose === "@coordinator" ? t.coordinator : loose);
	switch (checks.kind) {
		case "none":
		case "checking": return t.lockChecking;
		case "error": return t.lockChecksFailed;
		case "list":
			if (pipeline.chosen.usable === null && checks.missing.length === 0) return t.unusable;
			return checks.missing.length === 0 ? null : t.lockMissing(checks.missing.length);
	}
}
function sessionLock({ agents, model, effort, prompt, settingsFault }, { target, lists }, texts) {
	const t = texts.start;
	if (agents.kind === "loading") return t.lockAgentsLoading;
	if (agents.kind === "error") return t.lockAgentsFailed;
	if (agents.kind === "none") return t.lockNoAgent;
	if (effort.trim() !== "" && model.trim() === "") return t.lockEffort;
	if (target.talk !== null) {
		if (lists.settings === null) return t.lockTalkLoading;
		if (settingsFault !== null) return t.settingsFailed;
	}
	if (lists.settings === null && prompt.trim() === "") return t.lockSettingsLoading;
	if (prompt.trim() === "") return t.lockPrompt;
	return null;
}
/** What "Start" sends; called only without a lock, which vouches for the pipeline or the agent. */
function callOf({ id }, view) {
	const { mode, pipeline, agents, worktree } = view;
	if (mode !== "pipeline") {
		if (agents.kind !== "ok") throw new Error("start model: a session without agent, which sessionLock should have locked");
		return {
			kind: "session",
			request: {
				item: id,
				agent: agents.chosen,
				model: fieldValue(view.model),
				effort: fieldValue(view.effort),
				prompt: view.prompt.trim(),
				worktree
			}
		};
	}
	if (pipeline.kind !== "ok") throw new Error("start model: a run without pipelines, which pipelineLock should have locked");
	return {
		kind: "run",
		request: {
			items: [id],
			pipeline: pipeline.chosen.name,
			worktree,
			parallel: false,
			max: null,
			only: Object.fromEntries(pipeline.steps.filter((step) => step.on === false).map((step) => [step.id, []])),
			...setupsOf(pipeline)
		}
	};
}
/** The setups of the steps the run takes and of its coordinator that differ from the pipeline's. */
function setupsOf({ chosen: { usable }, coordinator, steps }) {
	if (usable === null || coordinator === null) return {
		setups: {},
		coordinator: null
	};
	return {
		setups: changedSetups([...usable.steps, ...usable.fix === null ? [] : [usable.fix]], steps.filter((step) => step.on !== false)),
		coordinator: changedSetup(usable.coordinator, coordinator)
	};
}
// src/host/plugin-ui/map/node.ts
function createNodePanel(host) {
	const panel = el("section", "k-node");
	/** What the panel shows now, null while it is closed. */
	let shown = null;
	/** Why the last "Open" failed; null while it worked. */
	let failure = null;
	/** Counts the panel's requests, so that only the answer to the latest one shows. */
	let acting = 0;
	function rerender() {
		if (shown !== null) render(shown);
	}
	/** Brings the terminal of the agent at work to the front; shows why not, if it did not. */
	async function showTerminal(star, terminal) {
		const mine = ++acting;
		const cause = await focusTerminal(terminal);
		if (mine !== acting) return;
		failure = cause === null ? null : {
			title: texts.map.node.terminalFailed,
			message: cause
		};
		if (shown?.star.id === star.id) rerender();
	}
	/** The badge of the agent at work at the star, with "Peek" and "Show terminal". */
	function atWork({ star, badge }) {
		if (badge === null) return [];
		const line = el("div", "k-node-state", el("span", `k-badge ${badgeClass(badge)}`, agentLogo(badge.agent, 14), badgeText(badge)));
		const peek = button("k-act", () => host.peek({
			terminal: badge.terminal,
			name: star.title,
			agent: badge.agent
		}, peek), texts.map.peek.open);
		peek.title = texts.map.peek.openHint;
		const show = button("k-act", () => void showTerminal(star, badge.terminal), texts.map.node.terminal);
		show.title = texts.map.node.terminalHint;
		showWithNavigation(show);
		return [line, el("div", "k-node-actions", peek, show)];
	}
	async function openFile(item) {
		const mine = ++acting;
		let cause;
		try {
			cause = causeOf$1(await transport.request(requests.itemOpen, {
				...host.project,
				id: item.id
			}));
		} catch {
			cause = texts.map.requestFailed;
		}
		if (mine !== acting) return;
		failure = cause === null ? null : {
			title: texts.map.node.openFailed(item.id),
			message: cause
		};
		rerender();
	}
	/** A blocked star names what it waits for; any other what it frees. */
	function relation(f, star) {
		const titleOf = (id) => {
			if (id === "@goal") return f.title;
			const to = f.stars.find((s) => s.id === id);
			if (to === void 0) throw new Error(`map: lane from ${star.id} leads to ${id}, which is no star of the field; a bug in buildField() of src/host/plugin-ui/map/model.ts, report it`);
			return to.title;
		};
		const waiting = star.state === "blocked" ? fieldLists(f).waiting.find((w) => w.id === star.id) : void 0;
		const frees = f.edges.filter((e) => e.from === star.id).map((e) => titleOf(e.to));
		if (waiting !== void 0) return texts.map.node.waitsFor(waiting.waitsFor);
		return frees.length === 0 ? null : texts.map.node.frees(frees);
	}
	/** "Start" of an open or built item or a container awaiting a talk, which opens the dialog "Start". */
	function starters({ item, star }) {
		const built = item.delivery === "built";
		const talk = talkReasonOf(item);
		if (!isOpen(item) && !built && (talk === null || star.state === "closed")) return [];
		const { id, title } = item;
		const t = texts.start;
		const node = button("k-act k-primary", () => host.start({
			id,
			title,
			built,
			talk
		}, node), icon("play"), t.open);
		node.title = t.openHint;
		node.dataset.start = id;
		return [node];
	}
	function actions(view) {
		const { item } = view;
		const open = button("k-act", () => void openFile(item), texts.map.node.open);
		open.title = texts.map.node.openHint;
		return [el("div", "k-node-actions", ...starters(view), open, button("k-act k-ghost", host.close, texts.map.node.close))];
	}
	function render(view) {
		const { field: f, star, item } = view;
		const rel = relation(f, star);
		const state = el("div", "k-node-state", el("span", `k-badge st-${star.state}`, texts.map.node.states[star.state]));
		if (star.delivery !== null) state.append(el("span", `k-badge dl-${star.delivery}`, texts.map.deliveries[star.delivery]));
		if (star.progress !== null) state.append(texts.map.node.progress(star.progress.done, star.progress.total));
		if (star.review) state.append(el("span", "k-badge k-review", texts.map.reviewSign));
		panel.replaceChildren(el("span", "k-eyebrow", texts.kinds[item.type]), el("span", "k-node-title", star.title), el("span", "k-mono", star.id), state, ...rel === null ? [] : [el("span", "k-node-rel", rel)], ...atWork(view), ...actions(view), ...failure === null ? [] : [el("div", "k-node-fail", el("strong", "", failure.title), failure.message)]);
		panel.setAttribute("aria-label", texts.map.node.label(star.title));
		if (panel.parentNode !== host.frame) host.frame.append(panel);
	}
	return {
		show(view) {
			if (shown?.star.id !== view.star.id) failure = null;
			shown = view;
			render(view);
		},
		hide() {
			shown = null;
			failure = null;
			panel.remove();
		},
		covers() {
			if (!panel.isConnected) return {
				width: 0,
				height: 0
			};
			const outer = host.frame.getBoundingClientRect();
			const box = panel.getBoundingClientRect();
			return {
				width: outer.right - box.left,
				height: box.bottom - outer.top
			};
		}
	};
}
/** A story, bug or todo that is not done; a done or dropped one offers no "Start". */
function isOpen(item) {
	return (item.type === "story" || item.type === "bug" || item.type === "todo") && item.delivered !== true && item.disposition !== "wontfix";
}
/** Why the host did not open the file, or null when it did. */
function causeOf$1(answer) {
	switch (answer.kind) {
		case "opened": return null;
		case "error": return answer.cause;
		case "no-workspace": {
			const { cause, next } = workspaceMessage(answer.problem);
			return `${cause} ${next}`;
		}
	}
}
// src/host/plugin-ui/map/peek.ts
function createPeek(host) {
	const p = texts.map.peek;
	const parts = {
		host,
		box: el("section", "k-peek-box"),
		head: el("div", "k-peek-head"),
		body: el("pre", "k-peek-lines"),
		toTerminal: button("k-act k-primary", () => void showTerminal(parts), p.toTerminal),
		open: null,
		inSight: true
	};
	const { box, body } = parts;
	showWithNavigation(parts.toTerminal);
	box.setAttribute("role", "dialog");
	body.tabIndex = 0;
	body.setAttribute("aria-label", p.lines);
	box.append(parts.head, body, el("div", "k-node-actions", parts.toTerminal, button("k-act k-ghost", () => close$1(parts), p.close)));
	new IntersectionObserver((entries) => {
		parts.inSight = entries.some((entry) => entry.isIntersecting);
		schedule(parts, 0);
	}).observe(host.frame);
	document.addEventListener("visibilitychange", () => schedule(parts, 0));
	box.addEventListener("keydown", (event) => {
		if (event.key !== "Escape") return;
		event.stopPropagation();
		close$1(parts);
	});
	return {
		open: (target, restore) => openOn(parts, target, restore),
		close: () => close$1(parts)
	};
}
function openOn(parts, target, restore) {
	stopReading(parts);
	parts.open = {
		target,
		restore,
		timer: null,
		asked: 0
	};
	const title = texts.map.peek.title(target.name);
	parts.box.setAttribute("aria-label", title);
	parts.head.replaceChildren(agentLogo(target.agent, 16), el("span", "k-peek-title", title));
	show(parts, { kind: "loading" });
	if (parts.box.parentNode !== parts.host.frame) parts.host.frame.append(parts.box);
	parts.body.focus({ preventScroll: true });
	schedule(parts, 0);
}
function close$1(parts) {
	const open = parts.open;
	if (open === null) return false;
	stopReading(parts);
	parts.open = null;
	parts.box.remove();
	open.restore();
	return true;
}
function stopReading(parts) {
	if (parts.open === null || parts.open.timer === null) return;
	window.clearTimeout(parts.open.timer);
	parts.open.timer = null;
}
/** Reads the lines once more in `delay` ms, while the overlay is open, in sight and the tab visible. */
function schedule(parts, delay) {
	stopReading(parts);
	const mine = parts.open;
	if (mine === null || !parts.inSight || document.hidden) return;
	mine.timer = window.setTimeout(() => void read(parts, mine), delay);
}
async function read(parts, mine) {
	const asked = ++mine.asked;
	let answer;
	try {
		answer = await transport.request(requests.terminalPeek, {
			terminal: mine.target.terminal,
			lines: 80
		});
	} catch {
		answer = {
			kind: "error",
			cause: texts.map.requestFailed
		};
	}
	if (parts.open !== mine || asked !== mine.asked) return;
	show(parts, answer);
	if (answer.kind === "denied") return;
	seen().then(() => {
		if (parts.open === mine && asked === mine.asked) schedule(parts, PEEK_EVERY_MS);
	});
}
async function showTerminal(parts) {
	const mine = parts.open;
	if (mine === null) return;
	const failure = await focusTerminal(mine.target.terminal);
	if (parts.open !== mine || failure === null) return;
	stopReading(parts);
	show(parts, {
		kind: "error",
		cause: failure
	});
}
function show(parts, shown) {
	const { body } = parts;
	const follow = followsEnd({
		top: body.scrollTop,
		height: body.scrollHeight,
		client: body.clientHeight
	});
	body.classList.toggle("k-peek-note", shown.kind !== "lines" || shown.lines.length === 0);
	body.classList.toggle("k-peek-fail", shown.kind === "error" || shown.kind === "denied");
	body.textContent = textOf(shown);
	if (follow) body.scrollTop = body.scrollHeight;
}
/** The text the overlay shows for `shown`. */
function textOf(shown) {
	const p = texts.map.peek;
	switch (shown.kind) {
		case "loading": return p.loading;
		case "lines": return shown.lines.length === 0 ? p.empty : shown.lines.join("\n");
		case "denied": return p.denied;
		case "error": return `${p.errorTitle}: ${shown.cause} ${p.errorNext}`;
	}
}
// src/host/plugin-ui/map/review-model.ts
/** The ids of the stars that await their review, by id. */
function openReviews(items) {
	return items.filter(awaitsReviewOnMap).map((item) => item.id).sort();
}
/** The open review after `current` in `reviews`, round to the first; null when there is none. */
function nextReview(reviews, current) {
	if (reviews.length === 0) return null;
	const at = current === null ? -1 : reviews.indexOf(current);
	const next = reviews[(at + 1) % reviews.length];
	if (next === void 0) throw new Error(`map: review index ${at + 1} outside ${reviews.length} reviews; a bug in nextReview() of src/host/plugin-ui/map/review-model.ts, report it`);
	return next;
}
// src/host/plugin-ui/map/selection-history.ts
const sameSelection = (left, right) => left.level === right.level && left.selected === right.selected;
function createSelectionHistory({ frame, current, restore }) {
	const back = [];
	const forward = [];
	function travel(from, to) {
		const before = current();
		for (let target = from.pop(); target !== void 0; target = from.pop()) {
			if (sameSelection(before, target)) continue;
			restore(target);
			if (sameSelection(before, current())) continue;
			to.push(before);
			return;
		}
	}
	frame.addEventListener("mousedown", suppressBrowserNavigation);
	frame.addEventListener("auxclick", suppressBrowserNavigation);
	frame.addEventListener("mouseup", (event) => {
		suppressBrowserNavigation(event);
		if (event.button === 3) travel(back, forward);
		else if (event.button === 4) travel(forward, back);
	});
	return { track(change) {
		const before = current();
		change();
		if (sameSelection(before, current())) return;
		back.push(before);
		forward.length = 0;
	} };
}
function suppressBrowserNavigation(event) {
	if (event.button === 3 || event.button === 4) event.preventDefault();
}
// src/host/plugin-ui/map/world.ts
/** The world's children for `scene`, back to front. */
function worldNodes(scene) {
	const freed = scene.selected === null ? null : unlocks(scene.field, scene.selected);
	const at = (id) => {
		const p = scene.drawn.points.get(id);
		if (p === void 0) throw new Error(`map: ${id} has no place in the layout; a bug in layout() of src/host/plugin-ui/map/model.ts, report it`);
		return p;
	};
	const lit = {
		...scene,
		dimmed: (id) => freed !== null && !freed.has(id),
		at
	};
	const { field: f, horizontal, pulse } = scene;
	const { nodes, open } = lanes(lit);
	const rings = f.stars.filter((s) => s.state === "blocked" && !s.guest && arriving(f, s.id) && !lit.dimmed(s.id)).map((s) => ({
		p: at(s.id),
		bug: s.bug
	}));
	const waves = f.stars.filter((s) => s.state === "free" && !s.guest).map((s) => waveNode(s, at(s.id), lit.dimmed(s.id), {
		horizontal,
		pulse
	}));
	const pulsing = pulseNodes(open, rings, scene.extent, horizontal, pulse);
	return [
		svg("g", { class: "k-behind" }, ...scene.drawn.orbits.map((o) => orbitNode(o, at(GOAL))), ...nodes),
		...pulsing.behind,
		svg("g", { class: "k-behind" }, ...waves),
		svg("g", {}, goalNode(f, at(GOAL), horizontal, pulse, lit.dimmed(GOAL)), ...stars(lit), frontNode(lit.selected), frontNode(null, "k-front-lit")),
		...pulsing.above
	];
}
/** The lanes of the field and the paths of the open ones the pulse runs along. */
function lanes(lit) {
	const { field: f, horizontal } = lit;
	const open = [];
	return {
		nodes: f.edges.flatMap((edge, i) => {
			const via = lit.drawn.via.get(laneKey(edge));
			if (via === void 0) return [];
			const route = [lit.at(edge.from), ...via];
			const d = edge.to === "@goal" ? goalLanePath(route, lit.at(GOAL), horizontal) : lanePath([...route, lit.at(edge.to)], i, horizontal);
			const faded = lit.dimmed(edge.from) || lit.dimmed(edge.to);
			if (!faded) open.push(d);
			return [svg("path", {
				class: `k-lane k-lane-open${faded ? " k-dim" : ""}`,
				d,
				"vector-effect": "non-scaling-stroke",
				"data-from": edge.from,
				"data-to": edge.to
			})];
		}),
		open
	};
}
/** The stars with their classes and the glint of closed ones. */
function stars(lit) {
	const { field: f, horizontal, pulse } = lit;
	const labelled = labelledStars(lit);
	const extra = (s) => [
		...s.id === lit.selected ? ["k-sel"] : [],
		...lit.dimmed(s.id) ? ["k-dim"] : [],
		...labelled.has(s.id) ? [] : ["k-quiet"]
	];
	const glint = (s) => s.state === "closed" ? delay(lit.at(s.id), horizontal, pulse) : null;
	return f.stars.map((s) => starNode(s, lit.at(s.id), {
		extra: extra(s),
		badge: badgeOf(lit.inputs, s.id),
		agents: s.ring === null ? [] : agentsUnder(lit.inputs, s.id),
		glint: glint(s)
	}));
}
/**
* The stars that keep their label, by what matters most: free, waiting, then guests; one that
* would overlap a label before it, and every closed star, names itself on hover and focus only.
*/
function labelledStars(lit) {
	const order = (s) => s.guest ? 2 : s.state === "free" ? 0 : 1;
	return pickLabels(lit.field.stars.filter((s) => s.state !== "closed").sort((a, b) => order(a) - order(b)).map((s) => ({
		id: s.id,
		box: labelBox(s, lit.at(s.id))
	})));
}
// src/host/plugin-ui/map/map.ts
/** The room `fitView` leaves around the field; the top keeps clear of the title. */
const PAD = 90;
/** Mounts the map into `root` and draws the field of the level shown last. */
function mountMap(root, init) {
	const view = createView(root, init);
	watchField(view);
	const redrawWork = redrawOnChange(() => draw$1(view));
	redrawWork([
		init.name,
		init.items,
		init.todos
	]);
	return {
		update(name, items, todos) {
			view.name = name;
			view.items = items;
			view.todos = todos;
			view.level = standingLevel(items, view.level);
			redrawWork([
				name,
				items,
				todos
			]);
		},
		close: () => view.live.stop()
	};
}
function createFrame() {
	const world = svg("g", { class: "k-world" });
	const canvas = svg("svg", {
		class: "k-svg",
		role: "group"
	}, fieldDefs(), world);
	const title = el("div", "k-title");
	const fieldBox = el("div", "k-field", canvas, title, el("div", "k-keys", texts.map.keys));
	const head = el("div", "k-head");
	return {
		frame: el("div", "k-root", head, fieldBox),
		head,
		fieldBox,
		title,
		canvas,
		world
	};
}
/** The map's state and parts; the parts' callbacks reach the view only after it exists. */
function createView(root, init) {
	const dom = createFrame();
	const start = {
		level: standingLevel(init.items, init.settings.level),
		field: null,
		points: /* @__PURE__ */ new Map(),
		shown: null,
		extent: {
			minX: 0,
			minY: 0,
			maxX: 0,
			maxY: 0
		},
		selected: null,
		lastReview: null,
		drawnLive: ""
	};
	const view = {
		...init,
		root,
		...dom,
		...start,
		controls: createControls({
			project: init.project,
			frame: dom.frame,
			fieldBox: dom.fieldBox,
			settings: init.settings,
			reload: init.reload,
			relayout: () => relayout(view),
			redraw: () => draw$1(view)
		}),
		camera: createCamera({
			world: dom.world,
			canvas: dom.canvas,
			key: () => view.level ?? "",
			rest: () => restView(view),
			activate: (id) => activate(view, id),
			peek: (id) => peekAt(view, id)
		}),
		focus: createStarFocus({
			canvas: dom.canvas,
			frame: dom.fieldBox,
			world: dom.world,
			escape: () => stepBack(view),
			follow: (p) => view.camera.follow(p)
		}),
		nodePanel: createNodePanel({
			project: init.project,
			frame: dom.fieldBox,
			close: () => select(view, null),
			peek: (target, opener) => openPeek(view, target, opener),
			start: init.start
		}),
		peek: createPeek({ frame: dom.fieldBox }),
		agentsList: createAgentsList({
			frame: dom.fieldBox,
			peek: (agent, opener) => openPeek(view, {
				terminal: agent.terminal,
				name: agent.title ?? texts.map.agents.untitled,
				agent: agent.agent
			}, opener)
		}),
		live: followLive(init.project, () => liveChanged(view)),
		history: createSelectionHistory({
			frame: dom.frame,
			current: () => ({
				level: view.level,
				selected: view.selected
			}),
			restore: (selection) => restoreSelection(view, selection)
		})
	};
	return view;
}
/** What the last answer of `work.live` knows, for the stars of the work items drawn. */
function inputsOf(view) {
	return liveInputs(view.live.current(), view.live.sessions(), starIdsOf(view.items));
}
/** What the list "Agents" shows for the last answer of `work.live`, and why workers are missing. */
function agentsShown(view) {
	const answer = view.live.current();
	if (answer === null) return {
		shown: { kind: "loading" },
		workersFailure: null
	};
	if (answer.kind === "failed") return {
		shown: {
			kind: "error",
			cause: answer.cause
		},
		workersFailure: null
	};
	if (answer.kind === "no-workspace") return {
		shown: {
			kind: "error",
			cause: workspaceMessage(answer.problem).cause
		},
		workersFailure: null
	};
	const workersFailure = answer.workers.kind === "error" ? answer.workers.cause : null;
	if (answer.agents.kind === "error") return {
		shown: {
			kind: "error",
			cause: answer.agents.cause
		},
		workersFailure
	};
	return {
		shown: {
			kind: "agents",
			agents: unlinkedAgents(inputsOf(view))
		},
		workersFailure
	};
}
/**
* Why the head says a badge may sit wrong: the single sessions unread, else the first agent whose
* turn cannot place it; null while neither is so.
*/
function placeFailure(view) {
	const sessions = view.live.sessions();
	if (sessions?.kind === "error" || sessions?.kind === "failed") return texts.start.sessionsFailed(sessions.cause);
	const lost = focusFailure(inputsOf(view).agents);
	if (lost === null) return null;
	return texts.map.focusFailed(lost.title ?? texts.map.agents.untitled, lost.cause);
}
/** What the field's head and badges show of the live state now. */
function liveSignature(view, f) {
	const inputs = inputsOf(view);
	return JSON.stringify([placeFailure(view), f.stars.map((s) => [badgeOf(inputs, s.id), agentsUnder(inputs, s.id)])]);
}
/** A new answer of `work.live`: the list "Agents" always, the field only when what it shows changed. */
function liveChanged(view) {
	view.showWaitingCount(waitingAgentCount(view.live.current()));
	const { shown, workersFailure } = agentsShown(view);
	view.agentsList.show(shown, workersFailure);
	if (view.field !== null && liveSignature(view, view.field) !== view.drawnLive) draw$1(view);
}
/** Opens the peek on `target`; closing it gives the focus back to `opener`, or to the field when a redraw replaced it. */
function openPeek(view, target, opener) {
	view.peek.open(target, () => {
		const back = opener.isConnected ? opener : view.world.querySelector(".k-star[tabindex=\"0\"]");
		if (back instanceof HTMLElement || back instanceof SVGElement) back.focus({ preventScroll: true });
	});
}
/** A click on the badge of the agent at the star `id`. */
function peekAt(view, id) {
	const badge = badgeOf(inputsOf(view), id);
	if (badge === null) return;
	const star = view.field?.stars.find((s) => s.id === id);
	openPeek(view, {
		terminal: badge.terminal,
		name: star?.title ?? id,
		agent: badge.agent
	}, view.canvas);
}
/** The badges and the doors' signs of who works below them in the field drawn now, with their stars' places. */
function signSpans(view) {
	const inputs = inputsOf(view);
	return (view.field?.stars ?? []).flatMap((star) => {
		const p = view.points.get(star.id);
		if (p === void 0) return [];
		const badge = badgeOf(inputs, star.id);
		if (badge !== null) return [{
			x: p.x,
			half: badgeHalf(badge)
		}];
		const under = star.ring === null ? [] : agentsUnder(inputs, star.id);
		return under.length === 0 ? [] : [{
			x: p.x,
			half: countHalf(under)
		}];
	});
}
/** The field fit into the frame, its bottom kept clear of the list "Agents" and its badges inside its edges. */
function restView(view) {
	const { clientWidth, clientHeight } = view.fieldBox;
	const room = agentsRoom(view.agentsList.node.offsetHeight, clientHeight, PAD);
	return clearSigns(fitView(view.extent, clientWidth, clientHeight - room, PAD), signSpans(view), {
		width: clientWidth,
		minX: view.extent.minX,
		maxX: view.extent.maxX
	});
}
/** Settles the camera on every resize and stops the motion while the field is out of sight. */
function watchField(view) {
	const settle = new ResizeObserver(() => {
		if (view.field !== null) view.camera.settle();
	});
	settle.observe(view.fieldBox);
	settle.observe(view.agentsList.node);
	new IntersectionObserver((entries) => {
		const latest = entries.at(-1);
		if (latest !== void 0) view.frame.classList.toggle("k-paused", !latest.isIntersecting);
	}).observe(view.fieldBox);
}
/** Esc closes the peek first, then the node panel, then climbs a level at a time. */
function stepBack(view) {
	if (view.peek.close()) return;
	if (view.selected !== null) select(view, null);
	else if (view.level !== null) go(view, parentOf(view, view.level));
}
/** "Horizontal" changed: another layout, so the field returns to `fitView`. */
function relayout(view) {
	view.camera.forget();
	draw$1(view);
}
/** The level above `of`, null for the project. */
function parentOf(view, of) {
	const above = levelChain(view.items, of).at(-2);
	if (above === void 0) throw new Error(`map: level ${of} has no level above it; a bug in levelChain() of src/host/plugin-ui/map/model.ts, report it`);
	return above;
}
const itemOf = (view, id) => view.items.find((item) => item.id === id);
function go(view, next, jump = false) {
	view.history.track(() => changeLevel(view, next, jump));
}
function restoreSelection(view, selection) {
	if (view.field === null) return;
	const level = standingLevel(view.items, selection.level);
	if (level !== view.level) changeLevel(view, level, true);
	showSelection(view, selectableStar(view.field, selection.selected)?.id ?? null);
}
/** Changes the level: down into a door or up a crumb with a ride, to a guest's field (`jump`) without one. */
function changeLevel(view, next, jump) {
	if (view.field === null) return;
	const before = view.level;
	const door = before === null ? null : childOn(view.items, next, before);
	view.level = next;
	view.selected = null;
	view.controls.keepLevel(next);
	if (door !== null) view.focus.prefer(door);
	draw$1(view);
	if (view.field === null) return;
	const { camera, fieldBox } = view;
	const end = camera.target();
	const doorAt = door === null ? void 0 : view.points.get(door);
	if (!jump && doorAt !== void 0) camera.ride(centreOn(doorAt, fieldBox.clientWidth, fieldBox.clientHeight, end.k * 4), end);
	else if (!jump && next !== null && childOn(view.items, before, next) !== null) camera.ride(zoomAt(end, .25, fieldBox.clientWidth / 2, fieldBox.clientHeight / 2), end);
	else {
		camera.stop();
		camera.apply(end);
	}
}
function activate(view, id) {
	const star = view.field?.stars.find((s) => s.id === id);
	if (star === void 0) return;
	if (star.guest) {
		const item = itemOf(view, id);
		if (item === void 0 && star.type !== "todo") throw new Error(`map: guest ${id} is missing from the work items; a bug in activate() of src/host/plugin-ui/map/map.ts, report it`);
		go(view, item?.parent ?? null, true);
	} else if (star.ring !== null) go(view, id);
	else select(view, id);
}
function select(view, id) {
	view.history.track(() => showSelection(view, id));
}
function showSelection(view, id) {
	if (id === view.selected) return;
	view.selected = id;
	draw$1(view);
	const p = id === null ? void 0 : view.points.get(id);
	if (p !== void 0) view.camera.follow(p, view.nodePanel.covers());
}
/** What "Compose run" does on the level shown: the page with its stories; null off a cut feature. */
function composeFeatureRun(view) {
	const work = cutFeatureWork(view.items, view.level);
	if (work === null) return null;
	return () => view.composeRun(work);
}
/** Goes to the next star with an open review and opens its node panel. */
function nextReviewStar(view) {
	const id = nextReview(openReviews(view.items), view.lastReview);
	const item = id === null ? void 0 : itemOf(view, id);
	if (item === void 0) return;
	view.lastReview = item.id;
	view.history.track(() => {
		changeLevel(view, item.parent, true);
		showSelection(view, item.id);
	});
}
function selectableStar(field, id) {
	return field?.stars.find((s) => s.id === id && !s.guest && s.ring === null);
}
/** The node panel of `selected` in `f`, or none. */
function drawNode(view, f) {
	const star = selectableStar(f, view.selected);
	if (star === void 0) {
		view.nodePanel.hide();
		return;
	}
	const item = itemOf(view, star.id);
	if (item === void 0) throw new Error(`map: star ${star.id} is missing from the work items; a bug in drawNode() of src/host/plugin-ui/map/map.ts, report it`);
	view.nodePanel.show({
		field: f,
		star,
		item,
		badge: badgeOf(inputsOf(view), star.id)
	});
}
/** Draws the field of `level`, or why it cannot. */
function draw$1(view) {
	try {
		view.field = buildField(view.items, view.level, view.name, view.todos);
	} catch (error) {
		if (!(error instanceof MapDataError)) throw error;
		view.field = null;
		view.showPath([{ label: view.name }], null);
		const box = el("div", "k-error", el("strong", "", texts.map.errorTitle), describeMapProblem(error), el("span", "", texts.map.errorNext));
		box.setAttribute("role", "alert");
		view.root.replaceChildren(box);
		return;
	}
	drawWorld(view, view.field);
	drawHead(view, view.field, {
		level: view.level,
		items: view.items,
		project: view.name,
		controls: view.controls,
		failure: placeFailure(view),
		reviews: openReviews(view.items).length,
		nextReview: () => nextReviewStar(view),
		composeRun: composeFeatureRun(view),
		showPath: view.showPath,
		go: (level) => go(view, level)
	});
	drawNode(view, view.field);
	if (!view.root.contains(view.fieldBox)) view.root.replaceChildren(view.frame);
	view.camera.apply(view.camera.target());
}
function describeMapProblem({ problem }) {
	switch (problem.kind) {
		case "unknownBlocker": return texts.map.unknownBlocker(problem.item, problem.blocker);
		case "missingLevel": return texts.map.missingLevel(problem.level);
		case "invalidLevel": return texts.map.invalidLevel(problem.level, texts.kinds[problem.type]);
	}
}
/** Lays `f` out and draws it into the world; a star the change moved glides there. */
function drawWorld(view, f) {
	const { horizontal, pulse, motion } = view.controls.settings();
	const drawn = layout(f, horizontal);
	view.points = drawn.points;
	view.extent = bounds([...drawn.points.values(), ...[...drawn.via.values()].flat()]);
	if (selectableStar(f, view.selected) === void 0) view.selected = null;
	const refocus = view.focus.held();
	view.drawnLive = liveSignature(view, f);
	view.world.replaceChildren(...worldNodes({
		inputs: inputsOf(view),
		field: f,
		drawn,
		extent: view.extent,
		horizontal,
		pulse,
		selected: view.selected
	}));
	const pointOf = (id) => {
		const point = drawn.points.get(id);
		if (point === void 0) throw new Error(`map: layout() placed no point for ${id}; a bug in src/host/plugin-ui/map/model.ts, report it`);
		return point;
	};
	const goal = pointOf(GOAL);
	const placed = new Map(f.stars.map((s) => [s.id, pointOf(s.id)]));
	const now = new Map([...placed, [GOAL, goal]]);
	if (motion && view.shown !== null && view.shown.level === view.level && !matchMedia("(prefers-reduced-motion: reduce)").matches) glide(view.world, view.shown.points, now);
	view.shown = {
		level: view.level,
		points: now
	};
	const first = f.stars.find((s) => s.state === "free" && !s.guest) ?? f.stars[0];
	view.focus.drawn(placed, first === void 0 ? null : first.id, refocus);
}
// src/host/plugin-ui/setup-fields.ts
let comboCount = 0;
/**
* The look of the comboboxes. The list floats fixed under its field, so the scrolling dialog body
* and the rounded step list do not clip it.
*/
const COMBO_CSS = `
.sd-combo{position:relative;display:flex}
.sd-field .sd-combo input{padding-right:30px}
.sd-combo-toggle{all:unset;box-sizing:border-box;position:absolute;right:1px;top:1px;bottom:1px;width:28px;display:flex;align-items:center;justify-content:center;border-radius:0 5px 5px 0;color:var(--oxo-muted-foreground);cursor:pointer;font-size:calc(11rem / 13)}
.sd-combo-toggle:hover{color:var(--oxo-foreground)}
.sd-combo-toggle:disabled{opacity:.5;cursor:not-allowed}
.sd-combo-list{position:fixed;z-index:70;box-sizing:border-box;margin:0;padding:4px;list-style:none;max-height:220px;overflow-y:auto;border:1px solid var(--oxo-border);border-radius:8px;background:var(--oxo-popover,var(--oxo-card));color:var(--oxo-foreground);box-shadow:0 6px 20px color-mix(in srgb,var(--oxo-foreground) 18%,transparent);font-size:1rem}
.sd-combo-list[hidden]{display:none}
.sd-combo-option{min-height:26px;display:flex;align-items:center;padding:0 8px;border-radius:5px;cursor:pointer;overflow-wrap:anywhere}
.sd-combo-option:hover,.sd-combo-option.sd-combo-active{background:var(--oxo-muted)}
.sd-combo-option[aria-selected=true]{font-weight:600}
`;
/**
* A labeled text field with a list of suggestions, free text allowed. The arrow button and
* ArrowDown show every suggestion; typing narrows them. A native datalist would show only the
* suggestions matching the field's value, and the host's webview places its popup off the field.
*/
function combo(spec) {
	comboCount += 1;
	const listId = `setup-combo-${comboCount}`;
	const input = document.createElement("input");
	input.type = "text";
	input.value = spec.value;
	input.placeholder = spec.placeholder;
	input.spellcheck = false;
	input.autocomplete = "off";
	input.setAttribute("role", "combobox");
	input.setAttribute("aria-autocomplete", "list");
	input.setAttribute("aria-expanded", "false");
	input.setAttribute("aria-controls", listId);
	if (spec.key !== void 0) input.dataset.key = spec.key;
	const list = el("ul", "sd-combo-list");
	list.id = listId;
	list.setAttribute("role", "listbox");
	list.hidden = true;
	const suggestions = new Suggestions(input, list, (option) => {
		input.value = option;
		spec.commit(option);
	});
	const toggle = button("sd-combo-toggle", () => {
		if (list.hidden) suggestions.show(spec.options);
		else suggestions.hide();
		input.focus();
	}, "▾");
	toggle.tabIndex = -1;
	toggle.setAttribute("aria-label", texts.start.showOptions(spec.label));
	toggle.addEventListener("mousedown", (event) => event.preventDefault());
	if (spec.closed !== void 0 && spec.closed !== null) {
		input.disabled = true;
		toggle.disabled = true;
		input.title = spec.closed;
	}
	input.addEventListener("input", () => {
		suggestions.show(matching(spec.options, input.value));
		spec.typed?.(input.value);
	});
	input.addEventListener("keydown", (event) => suggestions.key(event, spec.options));
	input.addEventListener("blur", () => suggestions.hide());
	input.addEventListener("change", () => spec.commit(input.value));
	return el("label", "sd-field", el("span", "", spec.label), el("div", "sd-combo", input, toggle), list);
}
const matching = (options, typed) => {
	const text = typed.trim().toLowerCase();
	return options.filter((option) => option.toLowerCase().includes(text));
};
/** The open list of a combobox: which suggestions it shows, the active one, and where it floats. */
var Suggestions = class {
	shown = [];
	active = -1;
	follow = (event) => {
		if (event.target !== this.list) this.hide();
	};
	input;
	list;
	pick;
	constructor(input, list, pick) {
		this.input = input;
		this.list = list;
		this.pick = pick;
	}
	/** Shows `options` under the field, the field's value marked; hides the list when none. */
	show(options) {
		if (options.length === 0) {
			this.hide();
			return;
		}
		this.shown = options;
		this.list.replaceChildren(...options.map((option, index) => this.optionNode(option, index)));
		this.place();
		if (this.list.hidden) {
			this.list.hidden = false;
			this.input.setAttribute("aria-expanded", "true");
			document.addEventListener("scroll", this.follow, true);
			window.addEventListener("resize", this.follow);
		}
		this.activate(options.indexOf(this.input.value));
	}
	hide() {
		if (this.list.hidden) return;
		this.list.hidden = true;
		this.active = -1;
		this.input.setAttribute("aria-expanded", "false");
		this.input.removeAttribute("aria-activedescendant");
		document.removeEventListener("scroll", this.follow, true);
		window.removeEventListener("resize", this.follow);
	}
	/** ArrowDown and ArrowUp open the list and move through it, Enter picks, Esc closes the list only. */
	key(event, options) {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (this.list.hidden) this.show(options);
			else this.activate(this.next(event.key === "ArrowDown" ? 1 : -1));
		} else if (event.key === "Enter" && !this.list.hidden) {
			const option = this.shown[this.active];
			if (option === void 0) return;
			event.preventDefault();
			this.choose(option);
		} else if (event.key === "Escape" && !this.list.hidden) {
			event.preventDefault();
			event.stopPropagation();
			this.hide();
		}
	}
	next(step) {
		if (this.active < 0) return step > 0 ? 0 : this.shown.length - 1;
		return (this.active + step + this.shown.length) % this.shown.length;
	}
	choose(option) {
		this.hide();
		this.pick(option);
	}
	optionNode(option, index) {
		const node = el("li", "sd-combo-option", option);
		node.id = `${this.list.id}-${index}`;
		node.setAttribute("role", "option");
		node.setAttribute("aria-selected", String(option === this.input.value));
		node.addEventListener("mousedown", (event) => event.preventDefault());
		node.addEventListener("click", () => this.choose(option));
		return node;
	}
	activate(index) {
		const nodes = [...this.list.children];
		for (const [at, node] of nodes.entries()) node.classList.toggle("sd-combo-active", at === index);
		this.active = index;
		const node = nodes[index];
		if (node === void 0) {
			this.input.removeAttribute("aria-activedescendant");
			return;
		}
		this.input.setAttribute("aria-activedescendant", node.id);
		node.scrollIntoView({ block: "nearest" });
	}
	/** Under the field, or above it when more room is there. */
	place() {
		const box = this.input.getBoundingClientRect();
		const below = window.innerHeight - box.bottom;
		const style = this.list.style;
		style.left = `${box.left}px`;
		style.width = `${box.width}px`;
		if (below >= 160 || below >= box.top) {
			style.top = `${box.bottom + 2}px`;
			style.bottom = "";
			style.maxHeight = `${Math.min(220, below - 8)}px`;
		} else {
			style.top = "";
			style.bottom = `${window.innerHeight - box.top + 2}px`;
			style.maxHeight = `${Math.min(220, box.top - 8)}px`;
		}
	}
};
/**
* Model and effort of a step for one run, after `agentField` when the run can pick the agent;
* `commit` gets both after a change of either.
*/
function setupFields(row, commit, typed, agentField) {
	const s = texts.start;
	let current = {
		model: row.model,
		effort: row.effort
	};
	const update = (field, notify) => (value) => {
		current = {
			...current,
			[field]: value
		};
		notify(current);
	};
	return el("div", agentField === void 0 ? "sd-fields sd-step-fields" : "sd-fields sd-step-fields sd-agent-fields", ...agentField === void 0 ? [] : [agentField], combo({
		label: s.modelLabel,
		value: row.model,
		options: row.models,
		placeholder: s.agentDefault,
		key: `model:${row.id}`,
		commit: update("model", commit),
		...typed === void 0 ? {} : { typed: update("model", typed) }
	}), combo({
		label: s.effortLabel,
		value: row.efforts === null ? "" : row.effort,
		get options() {
			return effortsFor(row.offer ?? row, current.model) ?? [];
		},
		placeholder: s.agentDefault,
		key: `effort:${row.id}`,
		closed: row.efforts === null ? s.noEffort(texts.agentName(row.agent)) : null,
		commit: update("effort", commit),
		...typed === void 0 ? {} : { typed: update("effort", typed) }
	}));
}
// src/host/plugin-ui/pipelines/model.ts
/** Another agent: the old one's model and effort do not fit it. */
function withAgent(agent) {
	return {
		agent,
		model: null,
		effort: null
	};
}
/** The offer for the agent the setup runs as, its own or the default; null for an agent not installed. */
function offerOf(offers, setup, defaultAgent) {
	const agent = setup.agent ?? defaultAgent;
	const offer = offers.find((offer) => offer.agent === agent);
	if (!offer) return null;
	return {
		...offer,
		efforts: effortsFor(offer, setup.model)
	};
}
/** Whether the effort can be set: not for an agent whose model carries the level. */
function effortOpen(offer) {
	return offer === null || offer.efforts !== null;
}
const setupOf = ({ agent, model, effort }) => ({
	agent,
	model,
	effort
});
/** The draft of a pipeline as saved. */
function draftOf(pipeline) {
	return {
		coordinator: setupOf(pipeline.coordinator),
		steps: pipeline.steps.map(setupOf)
	};
}
/**
* The first setup with an effort but no model, which the runner refuses: `coordinator`, the id of
* a step, or null when none.
*/
function effortWithoutModel(pipeline, draft) {
	const loose = (setup) => setup.effort !== null && setup.model === null;
	if (loose(draft.coordinator)) return "coordinator";
	const index = draft.steps.findIndex(loose);
	const step = pipeline.steps[index];
	return step === void 0 ? null : { step: step.id };
}
/** What `pipelines.save` gets for the draft, without the project. */
function saveRequestOf(pipeline, draft) {
	return {
		pipeline: pipeline.name,
		coordinator: draft.coordinator,
		steps: Object.fromEntries(pipeline.steps.map((step, index) => {
			const setup = draft.steps[index];
			if (setup === void 0) throw new Error(`pipelines model: the draft of ${pipeline.name} lacks step ${step.id}; a bug in src/host/plugin-ui/pipelines/page.ts, report it`);
			return [step.id, setup];
		}))
	};
}
// src/host/plugin-ui/pipelines/page.ts
const PIPELINES_CSS = `
.p-roles{display:flex;flex-direction:column;gap:10px}
.p-role{display:grid;grid-template-columns:minmax(0,0.8fr) repeat(3,minmax(0,1fr));gap:8px;align-items:end}
.p-role-name{display:flex;align-items:center;gap:6px;min-height:30px;font-size:1rem;font-weight:600}
.p-role-source{grid-column:1/-1;margin-top:-4px}
.p-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.sd-field input:disabled{opacity:.5;cursor:not-allowed}
@media (max-width:599px){.p-role{grid-template-columns:minmax(0,1fr)}}
`;
/** The empty state: why there is no pipeline and what will appear; the caller offers the action. */
function noPipelinesNotes() {
	return [el("p", "a-note settings-empty", texts.settings.noPipelines), el("p", "a-note", texts.pipelines.emptyWhy)];
}
/** Mounts the pipeline editor into the Settings section. */
function mountPipelines(root, project) {
	const s = texts.pipelines;
	const operator = operatorActions(root, project);
	const content = el("div", "a-content");
	root.replaceChildren(el("div", "a-head", operator.action("new-pipeline", texts.settings.createPipeline)), operator.feedback, content);
	let loaded = null;
	let chosen = null;
	/** The setups the user changed, by pipeline, until saved or discarded. */
	const drafts = /* @__PURE__ */ new Map();
	let saving = false;
	let note = null;
	let revision = 0;
	let readFailed = false;
	async function reload() {
		const current = ++revision;
		if (loaded === null || readFailed) content.replaceChildren(loadingNote(s.loading));
		let answer;
		try {
			answer = await transport.request(pipelineRequests.pipelinesSetups, project);
		} catch (error) {
			answer = {
				kind: "error",
				cause: messageOf(error)
			};
		}
		if (current !== revision) return;
		if (answer.kind !== "pipelines") {
			readFailed = true;
			const cause = answer.kind === "error" ? answer.cause : Object.values(workspaceMessage(answer.problem)).join(" ");
			content.replaceChildren(failureNote$1(s.errorTitle, cause), el("div", "", button("a-btn sm", () => void reload(), texts.settings.retry)));
			return;
		}
		if (!readFailed && note?.kind !== "saved" && JSON.stringify(loaded) === JSON.stringify(answer)) return;
		readFailed = false;
		loaded = answer;
		if (!answer.pipelines.some((pipeline) => pipeline.name === chosen)) chosen = answer.pipelines[0]?.name ?? null;
		draw();
	}
	function draw() {
		if (loaded === null) return;
		if (loaded.pipelines.length === 0) {
			content.replaceChildren(...noPipelinesNotes());
			return;
		}
		const pipeline = loaded.pipelines.find((p) => p.name === chosen);
		if (pipeline === void 0) throw new Error("pipelines page: the chosen pipeline is none of those pipelines.setups answered; a bug in src/host/plugin-ui/pipelines/page.ts, report it");
		content.replaceChildren(el("section", "a-card", el("div", "a-card-head", pipelineSelect(loaded.pipelines)), el("div", "a-card-body", ...pipelineBody(pipeline, loaded))));
	}
	function pipelineSelect(pipelines) {
		const select = document.createElement("select");
		select.className = "a-select";
		select.setAttribute("aria-label", s.pipelineLabel);
		for (const { name } of pipelines) select.append(new Option(name, name));
		select.value = chosen ?? "";
		select.addEventListener("change", () => {
			chosen = select.value;
			note = null;
			draw();
		});
		return select;
	}
	function pipelineBody(pipeline, { agents, defaultAgent }) {
		if (pipeline.kind === "unusable") return [failureNote$1(s.unusable, pipeline.cause)];
		const saved = draftOf(pipeline);
		const current = () => drafts.get(pipeline.name) ?? saved;
		const draft = current();
		const offers = agents.kind === "agents" ? agents.agents : [];
		const actions = foot(pipeline, current);
		const change = (next) => {
			if (JSON.stringify(next) === JSON.stringify(current())) return;
			if (JSON.stringify(next) === JSON.stringify(saved)) drafts.delete(pipeline.name);
			else drafts.set(pipeline.name, next);
			note = null;
			actions.update();
		};
		const coordinator = setupRow(texts.pipelines.coordinator, [], draft.coordinator, offers, defaultAgent, (agent) => {
			change({
				...current(),
				coordinator: withAgent(agent)
			});
			draw();
		}, (field) => change({
			...current(),
			coordinator: {
				...current().coordinator,
				...field
			}
		}));
		const steps = pipeline.steps.map((step, index) => {
			const changeStep = (update) => change({
				...current(),
				steps: current().steps.map((setup, at) => at === index ? update(setup) : setup)
			});
			return setupRow(step.kind === "fix" ? s.fixStep(step.id) : step.id, stepSource(step), draft.steps[index] ?? step, offers, defaultAgent, (agent) => {
				changeStep(() => withAgent(agent));
				draw();
			}, (field) => changeStep((setup) => ({
				...setup,
				...field
			})));
		});
		return [
			el("span", "a-hint", s.pipelineFile(pipeline.pipelineFile)),
			...agentsFault(agents),
			el("div", "p-roles", coordinator, ...steps),
			actions.view
		];
	}
	function foot(pipeline, current) {
		const save = button("a-btn", () => void saveSetups(pipeline, current()), saving ? s.saving : s.save);
		const reset = button("a-btn secondary", () => {
			drafts.delete(pipeline.name);
			note = null;
			draw();
		}, s.reset);
		const status = el("div", "sd-section");
		const view = el("div", "sd-section", el("div", "p-foot", save, reset), status);
		function update() {
			const changed = drafts.has(pipeline.name);
			const loose = effortWithoutModel(pipeline, current());
			save.disabled = saving || !changed || loose !== null;
			reset.disabled = saving || !changed;
			status.replaceChildren();
			if (loose !== null) status.append(el("span", "sd-why", s.effortWithoutModel(loose === "coordinator" ? s.coordinator : loose.step)));
			if (note?.kind === "saved") {
				const done = el("span", "a-hint", s.saved(note.files));
				done.setAttribute("role", "status");
				status.append(done);
			}
			if (note?.kind === "failed") status.append(failureNote$1(s.saveFailed, note.cause));
		}
		update();
		return {
			view,
			update
		};
	}
	async function saveSetups(pipeline, draft) {
		saving = true;
		note = null;
		draw();
		let answer;
		try {
			answer = await transport.request(pipelineRequests.pipelinesSave, {
				...project,
				...saveRequestOf(pipeline, draft)
			});
		} catch (error) {
			answer = {
				kind: "refused",
				cause: messageOf(error)
			};
		}
		saving = false;
		if (answer.kind === "saved") {
			if (drafts.get(pipeline.name) === draft) drafts.delete(pipeline.name);
			note = {
				kind: "saved",
				files: answer.files
			};
			await reload();
			return;
		}
		note = {
			kind: "failed",
			cause: answer.kind === "refused" ? answer.cause : Object.values(workspaceMessage(answer.problem)).join(" ")
		};
		if (!readFailed) draw();
	}
	reload();
	return { reload: () => void reload() };
}
function agentsFault(agents) {
	return agents.kind === "error" ? [el("span", "sd-why", `${texts.pipelines.agentsFailed}: ${agents.cause}`)] : [];
}
/** Where a step comes from, and the other pipelines a change of it reaches. */
function stepSource(step) {
	const s = texts.pipelines;
	return [s.stepFile(step.stepFile), ...step.sharedWith.length === 0 ? [] : [s.sharedWith(step.sharedWith)]];
}
/** The coordinator or a step: its name, the agent as a select, model and effort as comboboxes, and where it comes from. */
function setupRow(name, source, setup, offers, defaultAgent, changeAgent, changeField) {
	const s = texts.pipelines;
	const offer = offerOf(offers, setup, defaultAgent);
	const shownAgent = setup.agent ?? defaultAgent;
	const open = effortOpen(offer);
	let model = setup.model;
	const changeModel = (value) => {
		model = fieldValue(value);
		changeField({ model });
	};
	return el("div", "p-role", el("span", "p-role-name", agentLogo(shownAgent), el("span", "", name)), agentSelect(setup, offers, defaultAgent, changeAgent), combo({
		label: s.modelLabel,
		value: setup.model ?? "",
		options: offer?.models ?? [],
		placeholder: s.agentDefault,
		commit: changeModel,
		typed: changeModel
	}), combo({
		label: s.effortLabel,
		value: open ? setup.effort ?? "" : "",
		get options() {
			return offerOf(offers, {
				...setup,
				model
			}, defaultAgent)?.efforts ?? [];
		},
		placeholder: s.agentDefault,
		closed: open ? null : s.noEffort(texts.agentName(shownAgent)),
		commit: (value) => changeField({ effort: fieldValue(value) }),
		typed: (value) => changeField({ effort: fieldValue(value) })
	}), ...source.map((line) => el("span", "a-hint p-role-source", line)));
}
function agentSelect(setup, offers, defaultAgent, pick) {
	const s = texts.pipelines;
	const select = document.createElement("select");
	select.className = "a-select";
	select.append(new Option(s.runnerDefault(texts.agentName(defaultAgent)), ""));
	for (const { agent } of offers) select.append(new Option(texts.agentName(agent), agent));
	if (setup.agent !== null && !offers.some((o) => o.agent === setup.agent)) select.append(new Option(s.notInstalled(texts.agentName(setup.agent)), setup.agent));
	select.value = setup.agent ?? "";
	select.addEventListener("change", () => pick(fieldValue(select.value)));
	return el("label", "sd-field", el("span", "", s.agentLabel), select);
}
function failureNote$1(title, message) {
	const note = el("div", "a-result bad", el("strong", "", title), el("span", "a-error-text", message));
	note.setAttribute("role", "alert");
	return note;
}
// src/host/plugin-ui/requirements/css.ts
const REQUIREMENTS_CSS = `
.r-page{overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable}
.r-main{box-sizing:border-box;padding:var(--t-page-top) var(--t-page-side) 32px;display:flex;flex-direction:column;gap:var(--t-page-gap)}
.r-head{min-height:var(--t-head-row);display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--oxo-border)}
.r-tabs{display:flex;gap:2px}
.r-tab{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;min-height:28px;padding:0 8px;border-radius:6px;color:var(--oxo-muted-foreground);cursor:pointer}
.r-tab.on{color:var(--oxo-foreground);background:var(--oxo-muted);font-weight:600}
.r-tab:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
.r-count,.r-n{font-variant-numeric:tabular-nums;font-size:calc(12rem / 13);font-weight:400;color:var(--oxo-muted-foreground)}
.r-chips{display:flex;flex-wrap:wrap;gap:6px}
.r-chip{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:6px;min-height:24px;padding:0 10px;border:1px solid var(--oxo-border);border-radius:999px;cursor:pointer}
.r-chip:hover{background:var(--oxo-muted)}
.r-chip:focus-visible,.r-signal:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.r-chip[aria-pressed="true"]{background:var(--oxo-foreground);border-color:var(--oxo-foreground);color:var(--oxo-background)}
.r-chip[aria-pressed="true"] .r-n{color:inherit}
.r-head-end{margin-left:auto;display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:10px}
.r-signal{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:5px;min-width:24px;min-height:24px;padding:0 8px;border-radius:6px;font-variant-numeric:tabular-nums;color:var(--oxo-muted-foreground);cursor:pointer}
.r-signal:hover,.r-signal[aria-expanded="true"]{background:var(--oxo-muted)}
.r-signal::before{content:"";width:10px;height:9px;background:currentColor;clip-path:polygon(50% 0,100% 100%,0 100%);opacity:.7}
.r-signal.error{color:var(--oxo-destructive);font-weight:600}
.r-signal.error::before{opacity:1}
.r-findings{display:flex;flex-direction:column;gap:12px;padding:12px 14px;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card)}
.r-findings.danger{border-color:var(--oxo-destructive)}
.r-finding{display:flex;flex-direction:column;gap:8px}
.r-finding-title{font-weight:600}
.r-finding-title.danger{color:var(--oxo-destructive)}
.r-finding-lines{max-height:160px;overflow-y:auto;display:flex;flex-direction:column;gap:2px}
.r-finding-line{all:unset;box-sizing:border-box;min-height:24px;padding:3px 6px;border-radius:6px;font-family:ui-monospace,monospace;font-size:calc(12rem / 13);white-space:pre-wrap;overflow-wrap:anywhere;cursor:pointer}
.r-finding-line:hover{background:var(--oxo-muted)}
.r-finding-line:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
.r-finding-foot{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
.r-hint{font-size:calc(12rem / 13);font-weight:400;color:var(--oxo-muted-foreground)}
.r-error{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:8px;border:1px solid var(--oxo-destructive);color:var(--oxo-destructive);overflow-wrap:anywhere;white-space:pre-wrap}
.r-error[hidden]{display:none}
.r-card{flex:none;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);overflow:hidden}
.r-empty{padding:28px 14px;text-align:center;font-size:calc(14rem / 13);color:var(--oxo-muted-foreground)}
.r-row{position:relative;display:flex;align-items:center;gap:8px;min-height:32px;box-sizing:border-box;padding:0 14px 0 4px;border-left:3px solid transparent;cursor:pointer}
.r-row:hover{background:var(--oxo-muted)}
.r-row:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
.r-cell{display:contents}
.r-row:not(:hover):not(:focus-within) .r-quiet{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.r-title{flex:0 1 auto;min-width:0;max-width:880px;font-size:calc(14rem / 13);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-open{all:unset;box-sizing:border-box;flex:0 1 auto;min-width:24px;min-height:24px;font-size:calc(14rem / 13);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.r-open:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.r-row.depth-0 .r-title{font-weight:600}
.r-row.done .r-title{color:var(--oxo-muted-foreground)}
.r-grow{flex:1 1 0;min-width:8px}
.r-quiet{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:4px 8px;flex:none;max-width:calc(100% - 12em);padding:2px 0}
.r-id{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.r-mark{flex:none;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);white-space:nowrap}
.r-mark.accent{color:var(--oxo-primary);font-weight:600}
.r-mark.danger{color:var(--oxo-destructive);font-weight:600}
.r-row:hover .r-mark,.r-row:focus-within .r-mark{display:none}
.r-icon{width:16px;height:16px;flex:none;display:flex;color:var(--oxo-muted-foreground)}
.r-icon svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.r-icon-bug{color:var(--oxo-destructive)}
.r-sign{width:14px;height:14px;flex:none;display:flex;align-items:center;justify-content:center;color:var(--oxo-muted-foreground)}
.r-sign::before{content:"";box-sizing:border-box;width:10px;height:10px;border-radius:999px;border:1.5px solid currentColor}
.r-sign.s-doing::before{background:linear-gradient(90deg,currentColor 50%,transparent 50%)}
.r-sign.s-done::before{background:currentColor;opacity:.45}
.r-sign.s-blocked::before{border-style:dotted;border-width:2px}
.r-sign.s-raw::before{border-radius:1px;transform:rotate(45deg);width:8px;height:8px}
.r-sign.s-wontfix::before{opacity:.4}
.r-sign.next{color:var(--oxo-primary)}
.r-sign.next::before{background:currentColor;opacity:1}
.r-twisty{all:unset;box-sizing:border-box;width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;font-size:calc(11rem / 13);color:var(--oxo-muted-foreground);border-radius:4px}
button.r-twisty{cursor:pointer}
button.r-twisty:hover{color:var(--oxo-foreground);background:var(--oxo-background)}
.r-fin{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;min-height:24px;font-size:calc(12rem / 13);padding:0 8px;border-radius:999px;color:var(--oxo-muted-foreground);cursor:pointer;white-space:nowrap}
.r-fin:hover,.r-fin[aria-pressed=true]{background:var(--oxo-muted);color:var(--oxo-foreground)}
.r-fin:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.r-fin-root{padding:6px 10px 10px}
.r-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:28px;padding:0 12px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font:inherit;cursor:pointer;white-space:nowrap}
.r-btn:not(:disabled):not(.primary):not(.danger):hover{background:var(--oxo-muted)}
.r-btn:disabled{cursor:default;opacity:.7}
.r-btn.primary{background:var(--oxo-primary);border-color:var(--oxo-primary);color:var(--oxo-primary-foreground,var(--oxo-background));font-weight:500}
.r-btn.danger{background:var(--oxo-destructive);border-color:var(--oxo-destructive);color:var(--oxo-destructive-foreground,var(--oxo-background));font-weight:500}
.r-btn.ghost{background:transparent;border-color:transparent}
.r-btn.small{min-height:24px;padding:0 10px;font-size:calc(12rem / 13)}
.r-spin{width:12px;height:12px;flex:none;box-sizing:border-box;border-radius:999px;border:2px solid currentColor;border-right-color:transparent;animation:r-spin .8s linear infinite}
@keyframes r-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.r-spin{animation:none}}
.r-input{box-sizing:border-box;width:100%;min-height:28px;padding:4px 10px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font:inherit;font-weight:400}
.r-input.r-mono{font-family:ui-monospace,monospace}
.r-input:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-1px}
.r-head .r-search{flex:0 1 300px;min-width:150px;width:auto}
textarea.r-input{resize:vertical;min-height:72px}
.r-dialog{box-sizing:border-box;width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 32px);padding:0;border:1px solid var(--oxo-border);border-radius:12px;background:var(--oxo-card);color:var(--oxo-foreground)}
.r-dialog::backdrop{background:color-mix(in srgb,var(--oxo-background) 70%,transparent)}
.r-dialog form{display:flex;flex-direction:column;margin:0}
.r-dialog-head{padding:18px 20px 0;display:flex;flex-direction:column;gap:7px}
.r-dialog-head h2{margin:0;font-size:calc(17rem / 13);font-weight:600}
.r-dialog-body{padding:16px 20px;display:flex;flex-direction:column;gap:14px}
.r-dialog-foot{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;padding:12px 20px;border-top:1px solid var(--oxo-border);background:var(--oxo-muted)}
.r-form2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px}
.r-field{display:flex;flex-direction:column;gap:6px;font-weight:500}
.r-goes{display:flex;flex-direction:column;gap:6px}
.r-files{display:flex;flex-direction:column;max-height:240px;overflow-y:auto;border:1px solid var(--oxo-border);border-radius:8px;background:var(--oxo-background)}
.r-file{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding:6px 10px;border-bottom:1px solid var(--oxo-border)}
.r-file:last-child{border-bottom:0}
.r-file-title{overflow-wrap:anywhere}
.r-tag{font-size:calc(12rem / 13);padding:2px 8px;border-radius:999px;background:var(--oxo-muted)}
@media (max-width:899px){.r-main{padding-bottom:24px}}
@media (max-width:520px){.r-form2{grid-template-columns:minmax(0,1fr)}}
@media (max-width:479px){
.r-row:is(:hover,:focus-within){flex-wrap:wrap;padding-bottom:6px}
.r-row:is(:hover,:focus-within) .r-quiet{max-width:100%;flex-basis:100%;flex-wrap:wrap}
}
`;
// src/host/plugin-ui/requirements/forms.ts
/**
* What "Create todo" sends for the form: every field trimmed, one measure per non-empty line, an
* empty due or when as null. Null without work.
*/
function todoInput(form) {
	const work = form.work.trim();
	if (work === "") return null;
	return {
		work,
		measures: form.measures.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== ""),
		due: trimmedText(form.due),
		when: trimmedText(form.when)
	};
}
/** The text of a form field, trimmed and null while empty. */
function trimmedText(input) {
	const text = input.trim();
	return text === "" ? null : text;
}
/** What "Move" sends as the new id of `from`: `input` trimmed, null when empty or unchanged. */
function moveTarget(from, input) {
	const to = input.trim();
	return to === "" || to === from ? null : to;
}
/**
* What deleting `entry` takes along: the entry and every item below it, each after its parent.
* A todo or debt has nothing below.
*/
function goesWith(entry, items) {
	const below = (id, depth) => items.filter((item) => item.parent === id).flatMap((item) => [{
		id: item.id,
		type: item.type,
		title: item.title,
		depth
	}, ...below(item.id, depth + 1)]);
	return [{
		...entry,
		depth: 0
	}, ...below(entry.id, 1)];
}
// src/host/plugin-ui/requirements/dialogs.ts
/**
* A form as a modal `<dialog>` beside the page, so a redraw of the page keeps what is typed. A
* refusal stays in the form word for word; success closes it.
*/
function formDialog(spec) {
	const opener = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.focus : void 0;
	const error = el("div", "r-error");
	error.hidden = true;
	error.setAttribute("role", "alert");
	const cancel = button("r-btn ghost", () => dialog.close(), spec.cancel);
	const [first, ...more] = spec.sends;
	if (first === void 0) throw new Error(`The dialog ${spec.id} has nothing to send; report this bug.`);
	const sends = [first, ...more].map((entry, index) => {
		const node = el("button", index > 0 ? "r-btn" : spec.danger ? "r-btn danger" : "r-btn primary", entry.label);
		node.type = index === 0 ? "submit" : "button";
		return {
			...entry,
			node
		};
	});
	/** The button whose request is out, null while none is. */
	let busy = null;
	const sync = () => {
		for (const { node, label, send } of sends) {
			node.disabled = busy !== null || send() === null;
			node.replaceChildren(...busy === node ? [el("span", "r-spin"), label] : [label]);
			node.setAttribute("aria-busy", String(busy === node));
		}
		cancel.disabled = busy !== null;
		if (spec.aside !== void 0) spec.aside.disabled = busy !== null;
	};
	const run = async (node, send) => {
		if (send === null || busy !== null) return;
		busy = node;
		error.hidden = true;
		sync();
		const cause = await send();
		busy = null;
		sync();
		if (cause === null) {
			dialog.close();
			spec.after();
			return;
		}
		error.replaceChildren(el("strong", "", spec.failed), cause);
		error.hidden = false;
	};
	for (const { node, send } of sends.slice(1)) node.addEventListener("click", () => void run(node, send()));
	const title = el("h2", "", spec.title);
	title.id = spec.id;
	const form = el("form", "", el("div", "r-dialog-head", title, spec.description), el("div", "r-dialog-body", ...spec.fields, error), el("div", "r-dialog-foot", ...spec.aside === void 0 ? [] : [spec.aside, el("span", "r-grow")], cancel, ...sends.map((entry) => entry.node)));
	const dialog = el("dialog", "r-dialog", form);
	dialog.setAttribute("aria-labelledby", title.id);
	form.addEventListener("input", sync);
	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const [submit] = sends;
		if (submit !== void 0) run(submit.node, submit.send());
	});
	dialog.addEventListener("cancel", (event) => {
		if (busy !== null) event.preventDefault();
	});
	dialog.addEventListener("close", () => {
		dialog.remove();
		if (opener === void 0 || document.activeElement !== document.body) return;
		document.querySelector(`.r-page [data-focus="${CSS.escape(opener)}"]`)?.focus();
	});
	sync();
	document.body.append(dialog);
	dialog.showModal();
	(spec.focus ?? cancel).focus();
	return dialog;
}
function field(label, control, hint) {
	return el("label", "r-field", label, control, ...hint === void 0 ? [] : [el("span", "r-hint", hint)]);
}
function input(type, placeholder = "") {
	const node = el("input", "r-input");
	node.type = type;
	node.placeholder = placeholder;
	return node;
}
/**
* "New": one line and "Idea" (Enter), "Bug" and "Debt", each starting an agent session, and
* "Create todo …", which closes this dialog and opens that form.
*/
function captureDialog(launch, addTodo) {
	const t = texts.requirements.capture;
	const line = input("text", t.placeholder);
	const todo = button("r-btn ghost", () => {
		dialog.close();
		addTodo();
	}, t.todo);
	const dialog = formDialog({
		id: "r-capture-title",
		title: t.title,
		cancel: t.cancel,
		failed: t.failed,
		description: el("span", "r-hint", t.description),
		fields: [field(t.label, line)],
		focus: line,
		sends: captureKinds.map((kind) => ({
			label: t.kinds[kind],
			send: () => {
				const text = trimmedText(line.value);
				return text === null ? null : () => launch(kind, text);
			}
		})),
		aside: todo,
		after: () => {}
	});
}
function todoDialog(create, after) {
	const t = texts.requirements.todoForm;
	const work = input("text", t.workPlaceholder);
	const due = input("date");
	const when = input("text", t.whenPlaceholder);
	const measures = el("textarea", "r-input");
	measures.rows = 3;
	formDialog({
		id: "r-todo-title",
		title: t.title,
		cancel: t.cancel,
		failed: t.failed,
		description: el("span", "r-hint", t.description),
		fields: [
			field(t.work, work),
			el("div", "r-form2", field(t.due, due, t.dueHint), field(t.when, when, t.whenHint)),
			field(t.measures, measures, t.measuresHint)
		],
		focus: work,
		sends: [{
			label: t.submit,
			send: () => {
				const todo = todoInput({
					work: work.value,
					measures: measures.value,
					due: due.value,
					when: when.value
				});
				return todo === null ? null : () => create(todo);
			}
		}],
		after
	});
}
/** "Move" of the entry `from`, the new id prefilled with the old. */
function moveDialog(from, move, after) {
	const t = texts.requirements.moveForm;
	const to = input("text");
	to.value = from;
	to.classList.add("r-mono");
	to.spellcheck = false;
	formDialog({
		id: "r-move-title",
		title: t.title,
		cancel: t.cancel,
		failed: t.failed,
		description: el("span", "r-id", from),
		fields: [field(t.newId, to, t.newIdHint)],
		focus: to,
		sends: [{
			label: t.submit,
			send: () => {
				const target = moveTarget(from, to.value);
				return target === null ? null : () => move(target);
			}
		}],
		after
	});
}
/**
* "Delete" of an entry: names it and everything below it before anything goes. A refusal, such as
* a `blocked_by` that points at it, stays in the dialog word for word.
*/
function removeDialog(goes, remove, after) {
	const t = texts.requirements.removeForm;
	const [entry] = goes;
	if (entry === void 0) throw new Error("The dialog Delete names no entry; report this bug.");
	const files = goes.map((row) => {
		const node = el("div", "r-file", el("span", "r-tag", texts.kinds[row.type]), el("span", "r-file-title", row.title), el("span", "r-id", row.id));
		node.style.paddingLeft = `${10 + row.depth * 20}px`;
		return node;
	});
	formDialog({
		id: "r-remove-title",
		title: t.title,
		cancel: t.cancel,
		failed: t.failed,
		description: el("span", "r-id", entry.id),
		fields: [el("div", "r-goes", el("span", "r-hint", t.goes(goes.length)), el("div", "r-files", ...files)), el("span", "r-hint", entry.type === "debt" ? `${t.debtHint} ${t.hint}` : t.hint)],
		focus: null,
		danger: true,
		sends: [{
			label: t.submit,
			send: () => remove
		}],
		after
	});
}
// src/host/plugin-ui/requirements/icons.ts
const svgNamespace = "http://www.w3.org/2000/svg";
/** Outlines in a 16 x 16 box; todos stay off the tree. */
const outlines = {
	epic: "M8 2 14 5 8 8 2 5Z M2 8l6 3 6-3 M2 11l6 3 6-3",
	feature: "M3 14V2 M3 3h10l-3 3 3 3H3",
	story: "M4 2h8v12l-4-3-4 3Z",
	bug: "M5 7a3 3 0 0 1 6 0v3a3 3 0 0 1-6 0Z M8 7v6 M2 5l3 2 M14 5l-3 2 M2 13l3-2 M14 13l-3-2 M5.5 2 7 4 M10.5 2 9 4"
};
/** The icon of `type`, named `label` for the pointer and for screen readers. */
function typeIcon(type, label) {
	if (type === "todo") throw new Error("A todo reached the tree of src/host/plugin-ui/requirements; the tab Todos shows it. Report this bug.");
	const icon = document.createElement("span");
	icon.className = `r-icon r-icon-${type}`;
	icon.title = label;
	icon.setAttribute("role", "img");
	icon.setAttribute("aria-label", label);
	const svg = document.createElementNS(svgNamespace, "svg");
	svg.setAttribute("viewBox", "0 0 16 16");
	svg.setAttribute("aria-hidden", "true");
	const path = document.createElementNS(svgNamespace, "path");
	path.setAttribute("d", outlines[type]);
	svg.append(path);
	icon.append(svg);
	return icon;
}
// src/host/plugin-ui/requirements/rows.ts
const t$2 = () => texts.requirements;
/** Marks a node so a redraw can give the focus back to its successor. */
function keyed(node, key) {
	node.dataset.focus = key;
	return node;
}
/** Keeps the click and keys of a button in a row off the row, which opens the file. */
function inRow(node, hint) {
	node.title = hint;
	for (const kind of ["click", "keydown"]) node.addEventListener(kind, (event) => event.stopPropagation());
	return node;
}
function rowButton(key, label, hint, press) {
	return inRow(keyed(button("r-btn small ghost", press, label), key), hint);
}
/** "Start" of an open entry; `data-start` names it to the dialog, which gives the focus back. */
function startButtons(entry, actions) {
	if (!entry.startable) return [];
	const node = rowButton(`start:${entry.id}`, texts.start.open, texts.start.openHint, () => actions.start(entry, node));
	node.dataset.start = entry.id;
	return [node];
}
function entryButtons(entry, actions) {
	return [rowButton(`move:${entry.id}`, t$2().move, t$2().moveHint, () => actions.move(entry.id)), rowButton(`remove:${entry.id}`, t$2().remove, t$2().removeHint, () => actions.remove(entry))];
}
/** The sign of a state, its text as tooltip and for screen readers. */
function sign$1(state, label) {
	const node = el("span", `r-sign s-${state}`);
	node.title = label;
	node.setAttribute("role", "img");
	node.setAttribute("aria-label", label);
	return node;
}
function markNode(mark) {
	if (mark === null) return [];
	const { text, tone } = wordsOf(mark);
	return text === "" ? [] : [el("span", `r-mark ${tone}`, text)];
}
function wordsOf(mark) {
	const row = t$2().row;
	switch (mark.mark) {
		case "triage": return {
			text: row.triage[mark.triage],
			tone: "quiet"
		};
		case "review": return {
			text: row.review,
			tone: "accent"
		};
		case "unmet": return {
			text: row.unmet,
			tone: "danger"
		};
		case "waits": return {
			text: row.waitsFor(mark.slug),
			tone: "quiet"
		};
		case "bug": return {
			text: row.bug,
			tone: "danger"
		};
		case "due": return {
			text: row.due(mark.date),
			tone: "accent"
		};
		case "no-date": return {
			text: row.noDue,
			tone: "quiet"
		};
		case "debt": return {
			text: [...mark.size === null ? [] : [row.size(mark.size)], ...mark.state === "open" ? [] : [row.debtState[mark.state]]].join(" · "),
			tone: "quiet"
		};
	}
}
/** "✓ n" of finished entries: `toggle` shows or hides them. */
function finishedButton(key, { count, shown }, text, toggle) {
	const row = t$2().row;
	const label = shown ? row.hideFinished(count) : row.showFinished(count);
	const node = keyed(button("r-fin", toggle, text), `finished:${key}`);
	node.setAttribute("aria-pressed", String(shown));
	node.setAttribute("aria-label", label);
	return inRow(node, label);
}
/**
* The sign ▸/▾ of a node, for the pointer; the keys fold through the row. A leaf keeps its room
* empty.
*/
function twisty(row, fold) {
	if (row.expanded === null) return el("span", "r-twisty");
	const glyph = row.expanded ? "▾" : "▸";
	const open = row.expanded;
	const node = button("r-twisty", () => fold.expand(row.id, !open), glyph);
	node.tabIndex = -1;
	node.setAttribute("aria-hidden", "true");
	return inRow(node, open ? t$2().row.collapse : t$2().row.expand);
}
/** One line of the tree in one grid cell; tree.ts makes it a row of the treegrid. */
function treeRow(row, actions, fold) {
	const words = t$2().row;
	const state = words.state[row.state];
	const glyph = sign$1(row.state, row.next ? words.next(state) : state);
	if (row.next) glyph.classList.add("next");
	const finished = row.finished === null ? [] : [finishedButton(row.id, row.finished, words.finished(row.finished.count), () => fold.finished(row.id))];
	const progress = [];
	if (row.progress !== null) {
		const { kind, done, total } = row.progress;
		const node = el("span", "r-id", `${done}/${total}`);
		node.title = words.progress[kind](done, total);
		progress.push(node);
	}
	const cell = el("div", "r-cell", twisty(row, fold), typeIcon(row.type, texts.kinds[row.type]), glyph, el("span", "r-title", row.title), ...finished, el("span", "r-grow"), el("span", "r-quiet", el("span", "r-id", row.id), ...progress, ...startButtons(row, actions), ...entryButtons(row, actions)), ...markNode(row.mark));
	cell.setAttribute("role", "gridcell");
	const node = el("div", `r-row depth-${Math.min(row.depth, 1)}${row.state === "done" || row.state === "wontfix" ? " done" : ""}`, cell);
	node.style.paddingLeft = `${4 + row.depth * 20}px`;
	return node;
}
/** "Done" of an open todo. */
function doneButton(id, actions) {
	const busy = actions.finishing(id);
	const node = rowButton(`done:${id}`, t$2().markDone, t$2().markDoneHint, () => actions.finish(id));
	node.classList.remove("ghost");
	if (busy) {
		node.prepend(el("span", "r-spin"));
		node.disabled = true;
		node.setAttribute("aria-busy", "true");
	}
	return node;
}
/** A todo or debt as a line of the tree's make; its title is the button that opens the file. */
function flatRow(row, actions) {
	const label = t$2().row.state[row.done ? "done" : "todo"];
	const title = keyed(button("r-title r-open", () => actions.open(row.id), row.title), `row:${row.id}`);
	const node = el("div", `r-row${row.done ? " done" : ""}`, el("span", "r-twisty"), sign$1(row.done ? "done" : "todo", label), inRow(title, t$2().row.openHint), el("span", "r-grow"), el("span", "r-quiet", el("span", "r-id", row.id), ...startButtons(row, actions), ...row.finishable ? [doneButton(row.id, actions)] : [], ...entryButtons(row, actions)), ...markNode(row.mark));
	node.title = t$2().row.openHint;
	node.addEventListener("click", () => actions.open(row.id));
	return node;
}
// src/host/plugin-ui/requirements/head.ts
/** The head row and, while the signal is open, its findings below it. */
function head$1(view, parts, actions) {
	const t = texts.requirements;
	const tabs = el("div", "r-tabs", ...view.tabs.map(({ key, open }) => {
		const on = key === view.list.tab;
		const node = keyed(button(on ? "r-tab on" : "r-tab", () => actions.tab(key), t.tabs[key], el("span", "r-count", String(open))), `tab:${key}`);
		node.setAttribute("role", "tab");
		node.setAttribute("aria-selected", String(on));
		return node;
	}));
	tabs.setAttribute("role", "tablist");
	tabs.setAttribute("aria-label", t.tabsLabel);
	const create = keyed(button("r-btn primary", actions.create, t.create), "create");
	create.title = t.createHint;
	const { signal } = view;
	const row = el("div", "r-head", tabs, ...view.list.tab === "tree" ? [parts.search, chips(view, actions)] : [], el("div", "r-head-end", ...signal.level === "none" ? [] : [signalButton(signal, view.findingsOpen, actions.findings)], create));
	return view.findingsOpen && signal.level !== "none" ? [row, findings(view, actions)] : [row];
}
function chips(view, actions) {
	const t = texts.requirements;
	const group = el("div", "r-chips", ...view.chips.map(({ key, count }) => {
		const node = keyed(button("r-chip", () => actions.chip(key), t.chips[key], el("span", "r-n", String(count))), `chip:${key}`);
		node.setAttribute("aria-pressed", String(key === view.chip));
		node.title = t.chipHint;
		return node;
	}));
	group.setAttribute("role", "group");
	group.setAttribute("aria-label", t.chipsLabel);
	return group;
}
function signalButton(signal, open, press) {
	const label = texts.requirements.signal[signal.level](signal.count);
	const node = keyed(button(`r-signal ${signal.level}`, press, String(signal.count)), "signal");
	node.title = label;
	node.setAttribute("aria-label", label);
	node.setAttribute("aria-expanded", String(open));
	node.setAttribute("aria-controls", "r-findings");
	return node;
}
function failed(title, cause) {
	return el("div", "r-error", el("strong", "", title), cause);
}
/** What the signal stands for: the findings and the uncommitted files, or why either failed. */
function findings(view, actions) {
	const node = el("div", view.signal.level === "error" ? "r-findings danger" : "r-findings", ...findingParts(view, actions));
	node.id = "r-findings";
	return node;
}
function findingParts(view, actions) {
	const t = texts.requirements;
	const { details } = view;
	if (details === null) return [];
	if (details.kind === "error") return [failed(t.detailsFailed, details.cause)];
	if (details.kind === "no-workspace") {
		const { cause, next } = workspaceMessage(details.problem);
		return [failed(t.detailsFailed, `${cause} ${next}`)];
	}
	const { check, uncommitted, workDir } = details;
	const parts = [];
	if (check.kind === "error") parts.push(failed(t.check.failed, check.cause));
	else if (check.findings.length > 0) parts.push(checkFindings(check.findings, actions));
	if (uncommitted.kind === "error") parts.push(failed(t.uncommitted.failed, uncommitted.cause));
	else if (workDir !== null && uncommitted.count > 0) parts.push(el("div", "r-finding", el("div", "r-finding-title", t.uncommitted.title(uncommitted.count, workDir)), el("div", "r-finding-foot", keyed(button("r-btn", actions.sourceControl, t.uncommitted.show), "sourceControl"), el("span", "r-hint", t.uncommitted.hint))));
	return parts;
}
/** Cause and next step of a finding in the editor's language. */
function messageOfFinding(finding) {
	return (0, texts.requirements.check.findings[finding.rule])(finding);
}
/** The findings of the check, each opening the file of its entry. */
function checkFindings(list, actions) {
	const t = texts.requirements;
	const errors = list.filter((finding) => finding.severity === "error").length;
	const lines = list.map((finding, index) => {
		const line = keyed(button("r-finding-line", () => actions.open(finding.id), `${t.check.severity[finding.severity]} ${finding.id}: ${messageOfFinding(finding)}`), `finding:${index}`);
		line.title = t.row.openHint;
		return line;
	});
	return el("div", "r-finding", el("div", errors > 0 ? "r-finding-title danger" : "r-finding-title", t.check.title(errors, list.length - errors)), el("div", "r-finding-lines", ...lines), el("span", "r-hint", t.check.hint));
}
/** The search field of the head: `/` focuses it from outside a field, Escape empties it. */
function searchField$1(changed) {
	const t = texts.requirements;
	const node = el("input", "r-input r-search");
	node.type = "search";
	node.placeholder = t.search;
	node.setAttribute("aria-label", t.searchLabel);
	keyed(node, "search");
	node.addEventListener("input", changed);
	node.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || node.value === "") return;
		event.preventDefault();
		node.value = "";
		changed();
	});
	return node;
}
// src/host/plugin-ui/requirements/model.ts
/** The chips of the head, in their order: each filters the tree by one deviation. */
const CHIP_KEYS = [
	"next",
	"waiting",
	"bugs",
	"review"
];
/** The types the tab "Tree" lists; todos and debts have tabs of their own. */
const TREE_TYPES = [
	"epic",
	"feature",
	"story",
	"bug"
];
/**
* The page as it opens: on the tab, with the search and with the open nodes of `memory`. Without
* open nodes to restore, those that lead to something pressing are open.
*/
function initialPage(data, memory) {
	const { tab, query, open } = memory;
	return {
		data,
		details: null,
		tab,
		showDone: false,
		filter: {
			query,
			chip: null
		},
		findingsOpen: false,
		fold: open === null ? initialFold(treeOf(data)) : {
			open: new Set(open),
			done: /* @__PURE__ */ new Set()
		},
		folded: open !== null,
		filterClosed: /* @__PURE__ */ new Set(),
		failure: null,
		latest: {},
		finishing: /* @__PURE__ */ new Set()
	};
}
/** The page after `event`; the answer to an older request leaves the failure as it is. */
function update(page, event) {
	switch (event.kind) {
		case "listed": return {
			...page,
			data: event.data
		};
		case "detailed": {
			const next = {
				...page,
				details: event.details
			};
			return signalOf(event.details).level === "none" ? {
				...next,
				findingsOpen: false
			} : next;
		}
		case "tab": return {
			...page,
			tab: event.tab
		};
		case "showDone": return {
			...page,
			showDone: !page.showDone
		};
		case "query": return refiltered(page, {
			...page.filter,
			query: event.query
		});
		case "chip": return refiltered(page, {
			...page.filter,
			chip: page.filter.chip === event.chip ? null : event.chip
		});
		case "findings": return {
			...page,
			findingsOpen: !page.findingsOpen
		};
		case "expand": return filtering(page.filter) ? {
			...page,
			filterClosed: withId(page.filterClosed, event.id, !event.open)
		} : folded(page, {
			...page.fold,
			open: withId(page.fold.open, event.id, event.open)
		});
		case "finished": return folded(page, toggleFinished(page.fold, event.key));
		case "sent": return {
			...page,
			latest: {
				...page.latest,
				[event.act]: event.ticket
			},
			finishing: event.act === "done" ? /* @__PURE__ */ new Set([...page.finishing, event.subject]) : page.finishing
		};
		case "answered": {
			const finishing = new Set(page.finishing);
			if (event.act === "done") finishing.delete(event.subject);
			if (page.latest[event.act] !== event.ticket) return {
				...page,
				finishing
			};
			const { act, subject, cause } = event;
			const failure = cause === null ? null : {
				act,
				subject,
				cause
			};
			return {
				...page,
				finishing,
				failure
			};
		}
	}
}
/** The page under `filter`; a filter that differs opens every match again. */
function refiltered(page, filter) {
	return filter.query === page.filter.query && filter.chip === page.filter.chip ? page : {
		...page,
		filter,
		filterClosed: /* @__PURE__ */ new Set()
	};
}
/** The page with a new fold; one that opens or closes a node is the user's own from then on. */
function folded(page, fold) {
	return {
		...page,
		fold,
		folded: page.folded || fold.open !== page.fold.open
	};
}
/** What the editor remembers of the page: its tab, its search and the open nodes of its tree. */
function listMemory(page) {
	const { tab, filter, fold } = page;
	return {
		tab,
		query: filter.query,
		open: page.folded ? [...fold.open] : null
	};
}
/**
* The page on the tab "Tree" when `press` takes the search to the focus: a plain `/` on a page
* that shows, with no dialog open and no field holding the focus. Null for any other press.
*/
function slash(page, press) {
	const { key, modified, prevented, hidden, dialogOpen, inField } = press;
	if (key !== "/" || modified || prevented) return null;
	if (hidden || dialogOpen || inField) return null;
	return {
		...page,
		tab: "tree"
	};
}
/** What the page draws for its state. */
function pageView$1(page) {
	const tree = treeOf(page.data);
	const todos = todoRows(page);
	const debts = debtRows(page);
	const open = (rows) => rows.filter((row) => !row.done).length;
	return {
		project: page.data.project,
		tabs: [
			{
				key: "tree",
				open: tree.items.filter((item) => !tree.finished(item)).length
			},
			{
				key: "todos",
				open: open(todos)
			},
			{
				key: "debts",
				open: open(debts)
			}
		],
		chips: CHIP_KEYS.map((key) => ({
			key,
			count: tree.items.filter((item) => tree.passes(key, item)).length
		})),
		list: tabList(page, tree, todos, debts),
		details: page.details,
		signal: signalOf(page.details),
		chip: page.filter.chip,
		filtered: matcher(page.filter, tree) !== null,
		findingsOpen: page.findingsOpen,
		failure: page.failure,
		finishing: page.finishing
	};
}
function tabList(page, tree, todos, debts) {
	switch (page.tab) {
		case "tree": return {
			tab: "tree",
			rows: treeRows(tree, page),
			rootFinished: matcher(page.filter, tree) === null ? finishedOf(tree, tree.childrenOf(null), page.fold, "") : null
		};
		case "todos": {
			const count = todos.filter((row) => row.done).length;
			return {
				tab: "todos",
				rows: page.showDone ? todos : todos.filter((row) => !row.done),
				finished: count === 0 ? null : {
					count,
					shown: page.showDone
				}
			};
		}
		case "debts": return {
			tab: "debts",
			rows: debts
		};
	}
}
/** The signal of the head for what `requirements.details` answered. */
function signalOf(details) {
	if (details === null) return { level: "none" };
	if (details.kind !== "details") return {
		level: "error",
		count: 1
	};
	const { check, uncommitted } = details;
	const errors = errorsOf(check) + (uncommitted.kind === "error" ? 1 : 0);
	if (errors > 0) return {
		level: "error",
		count: errors
	};
	const quiet = warningsOf(check) + filesOf(uncommitted);
	return quiet === 0 ? { level: "none" } : {
		level: "quiet",
		count: quiet
	};
}
function errorsOf(check) {
	return check.kind === "error" ? 1 : check.findings.filter((finding) => finding.severity === "error").length;
}
function warningsOf(check) {
	return check.kind === "error" ? 0 : check.findings.filter((finding) => finding.severity === "warning").length;
}
function filesOf(uncommitted) {
	return uncommitted.kind === "files" ? uncommitted.count : 0;
}
const isUnit = (item) => item.type === "story" || item.type === "bug";
function treeOf({ items: all, frontier }) {
	const items = all.filter((item) => TREE_TYPES.includes(item.type));
	const ids = new Set(items.map((item) => item.id));
	const children = Map.groupBy(items, ({ parent }) => parent !== null && ids.has(parent) ? parent : null);
	const childrenOf = (id) => children.get(id) ?? [];
	const unitsBelow = (item) => childrenOf(item.id).flatMap((child) => [...isUnit(child) && child.disposition !== "wontfix" ? [child] : [], ...unitsBelow(child)]);
	const finished = (item) => {
		if (item.disposition === "wontfix") return true;
		if (isUnit(item)) return item.delivered === true;
		const units = unitsBelow(item);
		return units.length > 0 && units.every((unit) => unit.delivered === true);
	};
	const isNext = (item) => frontier.includes(item.id);
	const tests = {
		next: isNext,
		waiting: (item) => !finished(item) && item.blocked.length > 0,
		bugs: (item) => item.type === "bug" && !finished(item),
		review: (item) => item.awaitsReview === true
	};
	return {
		items,
		childrenOf,
		finished,
		isNext,
		unitsBelow,
		passes: (chip, item) => tests[chip](item)
	};
}
/** Whether an item passes the search, title or id without case, and the chip; null for no filter. */
function matcher(filter, tree) {
	if (!filtering(filter)) return null;
	const query = filter.query.trim().toLowerCase();
	const { chip } = filter;
	return (item) => (query === "" || item.title.toLowerCase().includes(query) || item.id.toLowerCase().includes(query)) && (chip === null || tree.passes(chip, item));
}
/** Whether a search or a chip filters the tree. */
function filtering({ query, chip }) {
	return query.trim() !== "" || chip !== null;
}
/** The rows of the tree, every entry after its parent. */
function treeRows(tree, page) {
	const matches = matcher(page.filter, tree);
	return matches === null ? foldedRows(tree, page.fold) : matchingRows(tree, matches, page.filterClosed);
}
/**
* The rows without a filter: the unfinished children of an open node, the finished ones once the
* fold asks for them.
*/
function foldedRows(tree, fold) {
	const rows = [];
	/** Appends the rows under `parent` while `showing`; answers whether any shows. */
	const visit = (parent, depth, showing) => {
		let any = false;
		for (const item of tree.childrenOf(parent)) {
			const at = rows.length;
			const kids = tree.childrenOf(item.id);
			const open = fold.open.has(item.id);
			const shown = showing && (!tree.finished(item) || fold.done.has(parent ?? ""));
			visit(item.id, depth + 1, shown && open);
			if (!shown) continue;
			rows.splice(at, 0, {
				...rowOf(tree, item),
				depth,
				parent,
				expanded: kids.length === 0 ? null : open,
				finished: finishedOf(tree, kids, fold, item.id)
			});
			any = true;
		}
		return any;
	};
	visit(null, 0, true);
	return rows;
}
/**
* The rows under a search or chip: only the matches and their ancestors, finished matches too,
* each node open unless the user closed it under this filter.
*/
function matchingRows(tree, matches, closed) {
	const rows = [];
	/** Appends the rows under `parent` while `showing`; answers whether any entry below matches. */
	const visit = (parent, depth, showing) => {
		let any = false;
		for (const item of tree.childrenOf(parent)) {
			const at = rows.length;
			const open = !closed.has(item.id);
			const below = visit(item.id, depth + 1, showing && open);
			if (!matches(item) && !below) continue;
			any = true;
			if (!showing) continue;
			rows.splice(at, 0, {
				...rowOf(tree, item),
				depth,
				parent,
				expanded: below ? open : null,
				finished: null
			});
		}
		return any;
	};
	visit(null, 0, true);
	return rows;
}
/** The finished entries of `kids` that wait behind "✓ n" at the node `key`; null without any. */
function finishedOf(tree, kids, fold, key) {
	const count = kids.filter((kid) => tree.finished(kid)).length;
	return count === 0 ? null : {
		count,
		shown: fold.done.has(key)
	};
}
function rowOf(tree, item) {
	const state = stateOf(tree, item);
	const talk = talkReasonOf(item);
	return {
		id: item.id,
		type: item.type,
		title: item.title,
		state,
		next: tree.isNext(item),
		startable: (isUnit(item) || talk !== null) && state !== "done" && state !== "wontfix",
		talk,
		progress: progressOf$1(tree, item),
		mark: markOf(tree, item, state)
	};
}
function stateOf(tree, item) {
	if (item.disposition === "wontfix") return "wontfix";
	if (tree.finished(item)) return "done";
	if (item.blocked.length > 0) return "blocked";
	if (isUnit(item)) return item.delivery === "open" ? "todo" : "doing";
	if (item.maturity === "raw") return "raw";
	return tree.unitsBelow(item).some((u) => u.delivery !== "open") ? "doing" : "todo";
}
function progressOf$1(tree, item) {
	if (isUnit(item)) {
		const { ticked, total } = item.progress.criteria;
		return total === 0 ? null : {
			kind: "criteria",
			done: ticked,
			total
		};
	}
	const units = tree.unitsBelow(item);
	if (units.length === 0) return null;
	return {
		kind: "units",
		done: units.filter((unit) => unit.delivered === true).length,
		total: units.length
	};
}
/** The most pressing deviation of a row: triage, review, an unmet verdict, waiting, an open bug. */
function markOf(tree, item, state) {
	const { disposition } = item;
	if (disposition === "needs-triage" || disposition === "needs-info" || disposition === "ready-for-human") return {
		mark: "triage",
		triage: disposition
	};
	if (item.awaitsReview === true) return { mark: "review" };
	if (item.delivery === "unmet") return { mark: "unmet" };
	const [blocker] = item.blocked;
	if (state === "blocked" && blocker !== void 0) return {
		mark: "waits",
		slug: blocker.slice(blocker.lastIndexOf("/") + 1)
	};
	if (item.type === "bug" && !tree.finished(item)) return { mark: "bug" };
	return null;
}
/**
* The fold the tree starts with: open is every node with an entry below that is next, awaits its
* review or is an open bug; no finished entry shows.
*/
function initialFold(tree) {
	const pressing = (item) => tree.isNext(item) || item.awaitsReview === true || tree.passes("bugs", item);
	const open = /* @__PURE__ */ new Set();
	const visit = (id) => {
		let any = false;
		for (const kid of tree.childrenOf(id)) if (visit(kid.id) || pressing(kid)) any = true;
		if (any && id !== null) open.add(id);
		return any;
	};
	visit(null);
	return {
		open,
		done: /* @__PURE__ */ new Set()
	};
}
/** "✓ n" at `key` shows or hides its finished children, and showing them opens a closed node. */
function toggleFinished(fold, key) {
	const done = new Set(fold.done);
	if (done.delete(key)) return {
		...fold,
		done
	};
	done.add(key);
	return {
		done,
		open: key === "" ? fold.open : /* @__PURE__ */ new Set([...fold.open, key])
	};
}
/** `ids` with `id` in it or out of it. */
function withId(ids, id, member) {
	const next = new Set(ids);
	if (member) next.add(id);
	else next.delete(id);
	return next;
}
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
/** The earliest date first, a todo without date after all with one, ties by id. */
function byDue(a, b) {
	if (a.due === b.due) return byId(a, b);
	if (a.due === null) return 1;
	if (b.due === null) return -1;
	return a.due < b.due ? -1 : 1;
}
/** The list starts at an entry without preselecting a review. */
function startTargetOf({ id, title, talk }) {
	return {
		id,
		title,
		built: false,
		talk
	};
}
/** The open todos and, once the details arrived, the done ones. */
function todoRows({ data, details }) {
	const known = details?.kind === "details" ? details : null;
	const todos = [...data.todos, ...known?.doneTodos ?? []].sort(byDue);
	const talks = new Map(data.items.filter((item) => item.type === "todo").map((item) => [item.id, talkReasonOf(item)]));
	return todos.map((todo) => {
		const review = known?.todoReviews.find((entry) => entry.id === todo.id);
		const finishable = todo.done === null;
		return {
			id: todo.id,
			kind: "todo",
			talk: talks.get(todo.id) ?? null,
			title: todo.title,
			done: !finishable && review === void 0,
			finishable,
			startable: finishable,
			mark: todoMark(todo, review)
		};
	});
}
function todoMark(todo, review) {
	if (review !== void 0) return { mark: review.awaitsReview ? "review" : "unmet" };
	if (todo.done !== null) return null;
	return todo.due === null ? { mark: "no-date" } : {
		mark: "due",
		date: todo.due
	};
}
/** The open and accepted debts and, once the details arrived, those a review still holds. */
function debtRows({ data, details }) {
	const held = details?.kind === "details" ? details.reviewDebts : [];
	const open = new Set(data.debts.map((debt) => debt.id));
	return [...data.debts, ...held].sort(byId).map((debt) => ({
		id: debt.id,
		kind: "debt",
		talk: null,
		title: debt.title,
		done: false,
		finishable: false,
		startable: open.has(debt.id),
		mark: debtMark(debt)
	}));
}
function debtMark(debt) {
	if (debt.awaitsReview) return { mark: "review" };
	if (debt.delivery === "unmet") return { mark: "unmet" };
	return {
		mark: "debt",
		size: debt.size,
		state: debt.state
	};
}
// src/host/plugin-ui/requirements/tree.ts
/** The rows of a treegrid, in order. */
const rowsIn = (grid) => [...grid.querySelectorAll(":scope > [role=row]")];
/** Makes `row` the one Tab stop of `grid`: it and its buttons take Tab, every other row's not. */
function rove(grid, row) {
	for (const other of rowsIn(grid)) {
		const on = other === row;
		other.tabIndex = on ? 0 : -1;
		for (const node of other.querySelectorAll("button:not(.r-twisty)")) node.tabIndex = on ? 0 : -1;
	}
}
/**
* The tree's rows as a treegrid, or the line that says the tree is empty, and below them the line
* "✓ n" of the finished roots.
*/
function treeGrid(view, actions, tree) {
	const t = texts.requirements;
	const { rows, rootFinished, filtered } = view;
	const foot = rootFinished === null ? [] : [el("div", "r-fin-root", finishedButton("", rootFinished, t.row.finishedEntries(rootFinished.count), () => tree.finished("")))];
	if (rows.length === 0) return [el("div", "r-empty", filtered ? t.noMatch : t.empty.tree), ...foot];
	const grid = el("div", "r-lines");
	grid.setAttribute("role", "treegrid");
	grid.setAttribute("aria-label", t.row.treeLabel);
	for (const row of rows) {
		const siblings = rows.filter((other) => other.parent === row.parent);
		const node = keyed(treeRow(row, actions, tree), `row:${row.id}`);
		node.setAttribute("role", "row");
		node.setAttribute("aria-level", String(row.depth + 1));
		node.setAttribute("aria-setsize", String(siblings.length));
		node.setAttribute("aria-posinset", String(siblings.indexOf(row) + 1));
		if (row.expanded !== null) node.setAttribute("aria-expanded", String(row.expanded));
		node.dataset.id = row.id;
		node.title = t.row.openHint;
		node.addEventListener("click", () => actions.open(row.id));
		node.addEventListener("focusin", () => {
			if (node.tabIndex === 0) return;
			rove(grid, node);
			tree.activate(row.id);
		});
		grid.append(node);
	}
	const all = rowsIn(grid);
	const stop = all.find((node) => node.dataset.id === tree.active()) ?? all[0];
	if (stop !== void 0) rove(grid, stop);
	grid.addEventListener("keydown", (event) => keys(event, grid, view, actions, tree));
	return [grid, ...foot];
}
/** The keys of the treegrid, on the row that holds the focus; keys on its buttons stay theirs. */
function keys(event, grid, { rows }, actions, tree) {
	const target = event.target;
	if (!(target instanceof HTMLElement)) return;
	if (target.getAttribute("role") !== "row") return;
	if (event.ctrlKey || event.metaKey || event.altKey) return;
	const all = rowsIn(grid);
	const at = all.indexOf(target);
	const row = rows[at];
	if (row === void 0) return;
	const go = (node) => {
		if (node === void 0) return;
		rove(grid, node);
		node.focus();
	};
	switch (event.key) {
		case "ArrowDown":
			go(all[at + 1]);
			break;
		case "ArrowUp":
			go(all[at - 1]);
			break;
		case "Home":
			go(all[0]);
			break;
		case "End":
			go(all.at(-1));
			break;
		case "ArrowRight":
			if (row.expanded === false) tree.expand(row.id, true);
			else if (rows[at + 1]?.parent === row.id) go(all[at + 1]);
			break;
		case "ArrowLeft":
			if (row.expanded === true) tree.expand(row.id, false);
			else if (row.parent !== null) go(all.find((node) => node.dataset.id === row.parent));
			break;
		case "Enter":
			if (event.repeat) return;
			actions.open(row.id);
			break;
		default: return;
	}
	event.preventDefault();
}
// src/host/plugin-ui/requirements/page.ts
/** The page for the project. */
function requirementsPage(project, data, host) {
	const root = el("div", "r-page");
	let page = initialPage(data, host.memory);
	/** The row that holds the tree's Tab stop: where the focus goes, not what the page shows. */
	let active = null;
	/** Tells the answers of the requests that act apart, so only the latest of each counts. */
	let tickets = 0;
	const search = searchField$1(() => dispatch({
		kind: "query",
		query: search.value
	}));
	search.value = page.filter.query;
	function turnTo(next) {
		page = next;
		host.keep(listMemory(page));
		draw();
	}
	function dispatch(event) {
		turnTo(update(page, event));
	}
	/** Sends a request that acts; resolves null once it worked, else why not. */
	async function ask(request, input) {
		try {
			return causeOf(await transport.request(request, {
				...project,
				...input
			}));
		} catch {
			return texts.requirements.requestFailed;
		}
	}
	/** Sends a request the page itself shows the failure of, until its next success. */
	async function act(kind, subject, request, input) {
		const ticket = ++tickets;
		dispatch({
			kind: "sent",
			act: kind,
			ticket,
			subject
		});
		dispatch({
			kind: "answered",
			act: kind,
			ticket,
			subject,
			cause: await ask(request, input)
		});
		if (kind === "done") loadDetails();
	}
	/** The answer shown last, as text, so an unchanged one redraws nothing. */
	let shown = "";
	let asked = 0;
	async function loadDetails() {
		const mine = ++asked;
		let details;
		try {
			details = await transport.request(requirementRequests.details, project);
		} catch {
			details = {
				kind: "error",
				cause: texts.requirements.requestFailed
			};
		}
		const text = JSON.stringify(details);
		if (mine !== asked || text === shown) return;
		shown = text;
		dispatch({
			kind: "detailed",
			details
		});
	}
	const changed = () => void loadDetails();
	const actions = {
		open: (id) => void act("open", id, requirementRequests.open, { id }),
		start: (entry, opener) => host.start(startTargetOf(entry), opener),
		finish: (id) => void act("done", id, requirementRequests.todoDone, { id }),
		finishing: (id) => page.finishing.has(id),
		move: (id) => moveDialog(id, (to) => ask(requirementRequests.move, {
			id,
			to
		}), changed),
		remove: (entry) => removeDialog(goesWith(typed(entry), page.data.items), () => ask(requirementRequests.remove, { id: entry.id }), changed)
	};
	const tree = {
		expand: (id, open) => dispatch({
			kind: "expand",
			id,
			open
		}),
		finished: (key) => dispatch({
			kind: "finished",
			key
		}),
		active: () => active,
		activate: (id) => {
			active = id;
		}
	};
	const create = () => captureDialog((capture, text) => ask(requirementRequests.capture, {
		capture,
		text
	}), () => todoDialog((todo) => ask(requirementRequests.todoAdd, todo), changed));
	function rows(view) {
		const t = texts.requirements;
		const { list } = view;
		if (list.tab === "tree") {
			const { rows, rootFinished } = list;
			return treeGrid({
				rows,
				rootFinished,
				filtered: view.filtered
			}, actions, tree);
		}
		const foot = list.tab === "todos" && list.finished !== null ? [el("div", "r-fin-root", finishedButton(list.tab, list.finished, t.row.finishedEntries(list.finished.count), () => dispatch({ kind: "showDone" })))] : [];
		if (list.rows.length === 0) return [el("div", "r-empty", t.empty[list.tab]), ...foot];
		return [el("div", "r-lines", ...list.rows.map((row) => flatRow(row, actions))), ...foot];
	}
	function failureNode({ failure }) {
		if (failure === null) return [];
		const { failed } = texts.requirements;
		const node = el("div", "r-error", el("strong", "", failure.act === "sourceControl" ? failed.sourceControl : failed[failure.act](failure.subject)), failure.cause);
		node.setAttribute("role", "alert");
		return [node];
	}
	function draw() {
		const held = document.activeElement instanceof HTMLElement && root.contains(document.activeElement) ? document.activeElement : null;
		const caret = [search.selectionStart, search.selectionEnd];
		const view = pageView$1(page);
		root.replaceChildren(el("main", "r-main", ...head$1(view, { search }, {
			tab: (tab) => dispatch({
				kind: "tab",
				tab
			}),
			chip: (chip) => dispatch({
				kind: "chip",
				chip
			}),
			findings: () => dispatch({ kind: "findings" }),
			create,
			open: actions.open,
			sourceControl: () => void act("sourceControl", "", requirementRequests.sourceControl, {})
		}), ...failureNode(view), el("div", "r-card", ...rows(view))));
		if (held === null) return;
		const next = root.contains(held) ? held : successorOf(held);
		next?.focus({ preventScroll: true });
		if (next === search) search.setSelectionRange(...caret);
	}
	function successorOf({ dataset }) {
		if (dataset.focus === void 0) return null;
		return root.querySelector(`[data-focus="${CSS.escape(dataset.focus)}"]`);
	}
	document.addEventListener("keydown", (event) => {
		if (!root.isConnected) return;
		const target = event.target;
		const next = slash(page, {
			key: event.key,
			modified: event.ctrlKey || event.metaKey || event.altKey,
			prevented: event.defaultPrevented,
			hidden: root.closest("[hidden]") !== null,
			dialogOpen: document.querySelector("dialog[open], .a-scrim") !== null,
			inField: target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select") !== null)
		});
		if (next === null) return;
		event.preventDefault();
		turnTo(next);
		search.focus();
	});
	draw();
	loadDetails();
	const polls = paced(loadDetails, 0, seen);
	const poll = setInterval(() => {
		if (!root.isConnected) clearInterval(poll);
		else if (root.closest("[hidden]") === null) polls.ask();
	}, DETAILS_EVERY_MS);
	return {
		view: root,
		update(next) {
			dispatch({
				kind: "listed",
				data: next
			});
			loadDetails();
		}
	};
}
/** A row of any tab with the type the dialog "Delete" names it by. */
function typed(entry) {
	const type = "type" in entry ? entry.type : entry.kind;
	return {
		id: entry.id,
		title: entry.title,
		type
	};
}
/** Why a request did not work, in words to show; null when it did. */
function causeOf(answer) {
	switch (answer.kind) {
		case "done":
		case "launched": return null;
		case "refused": return answer.cause;
		case "setting": return settingFaultText(answer.fault, texts);
		case "no-workspace": {
			const { cause, next } = workspaceMessage(answer.problem);
			return `${cause} ${next}`;
		}
	}
}
const RUNS_CSS = [
	`
.a-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;flex:none;min-height:30px;padding:0 12px;border-radius:6px;border:1px solid var(--oxo-primary);font-size:1rem;font-weight:500;cursor:pointer;background:var(--oxo-primary);color:var(--oxo-primary-foreground,var(--oxo-background))}
.a-btn.secondary{background:var(--oxo-background);border-color:var(--oxo-border);color:var(--oxo-foreground);font-weight:400}
.a-btn.secondary:not(:disabled):hover{background:var(--oxo-accent)}
.a-btn.ghost{background:transparent;border-color:transparent;color:var(--oxo-foreground);font-weight:400}
.a-btn.ghost:not(:disabled):hover{background:var(--oxo-muted)}
.a-btn.danger{background:var(--oxo-destructive);border-color:var(--oxo-destructive);color:var(--oxo-destructive-foreground,var(--oxo-background))}
.a-btn.sm{min-height:24px;padding:0 10px;font-size:calc(12rem / 13)}
.a-btn:disabled{opacity:.6;cursor:default}
.a-btn:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-spin{width:12px;height:12px;flex:none;box-sizing:border-box;border-radius:999px;border:2px solid currentColor;border-right-color:transparent;animation:a-spin .8s linear infinite}
@keyframes a-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.a-spin{animation:none}}
.a-eyebrow{margin:0;font-size:1rem;font-weight:600;color:var(--oxo-foreground)}
.a-num{font-variant-numeric:tabular-nums;font-size:calc(12rem / 13);font-weight:400;color:var(--oxo-muted-foreground)}
.a-tags{display:flex;gap:6px;flex-wrap:wrap}
.a-tag{font-size:calc(12rem / 13);padding:2px 8px;border-radius:999px;background:var(--oxo-muted);color:var(--oxo-foreground)}
.a-card{border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);overflow:hidden}
.a-card-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding:10px 14px;border-bottom:1px solid var(--oxo-border)}
.a-card-hint{flex-basis:100%;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.a-line{position:relative;display:flex;align-items:center;gap:8px;min-height:32px;box-sizing:border-box;padding:0 14px;font-size:calc(14rem / 13)}
.a-line:not(:hover):not(:focus-within) .a-quiet{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.a-line-title{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a-line-grow{flex:1 1 0;min-width:8px}
.a-line[tabindex]:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
.a-quiet,.a-side,.a-mark{flex:none;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);white-space:nowrap}
.a-pos{width:18px;flex:none;text-align:right;font-size:calc(12rem / 13);font-variant-numeric:tabular-nums;color:var(--oxo-muted-foreground)}
.a-mark.accent{color:var(--oxo-primary);font-weight:600}
.a-mark.danger{color:var(--oxo-destructive);font-weight:600}
.a-sign{width:14px;height:14px;flex:none;display:flex;align-items:center;justify-content:center;color:var(--oxo-muted-foreground)}
.a-sign::before{content:"";box-sizing:border-box;width:10px;height:10px;border-radius:999px;border:1.5px solid currentColor}
.a-sign.t-accent{color:var(--oxo-primary)}
.a-sign.t-accent::before{background:linear-gradient(90deg,currentColor 50%,transparent 50%);animation:a-pulse 1.6s ease-in-out infinite}
@keyframes a-pulse{0%,100%{opacity:1}50%{opacity:.4}}
@media (prefers-reduced-motion:reduce){.a-sign.t-accent::before{animation:none}}
.a-sign.t-success::before{background:currentColor;opacity:.45}
.a-sign.t-warning::before{border-style:dotted;border-width:2px}
.a-sign.t-danger{color:var(--oxo-destructive)}
.a-sign.t-danger::before{background:currentColor}
`,
	`
.a-page{flex:1;min-height:0;display:flex;flex-direction:column;gap:var(--t-page-gap);padding:var(--t-page-top) var(--t-page-side) 0;box-sizing:border-box;overflow-y:auto;scrollbar-gutter:stable}
.a-head{min-height:var(--t-head-row);flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--oxo-border)}
.a-name{font-size:calc(15rem / 13);font-weight:600}
.a-head-end{margin-left:auto}
.a-runs-page{display:grid;grid-template:minmax(0,1fr) / minmax(0,1fr);gap:0;padding:0;overflow:hidden;scrollbar-gutter:auto}
.a-runs-page.a-run-open{grid-template-columns:minmax(352px,1fr) minmax(0,1.2fr)}
.a-run-list,.a-run-pane{min-width:0;min-height:0;overflow-y:auto;box-sizing:border-box}
.a-sheet{max-width:784px;margin:0 auto;padding:var(--t-page-top) 24px 32px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px}
.a-run-group{display:flex;flex-direction:column;gap:8px}
.a-run-group+.a-run-group{margin-top:8px}
.a-run-group-head{margin:0;display:flex;align-items:baseline;gap:8px;font-size:1rem}
button.a-run-card{all:unset;box-sizing:border-box;width:100%;min-height:48px;display:flex;align-items:flex-start;gap:12px;padding:12px 16px;border:1px solid var(--oxo-border);border-radius:12px;background:var(--oxo-card);cursor:pointer}
button.a-run-card:hover{background:var(--oxo-accent)}
button.a-run-card:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:2px}
button.a-run-card[aria-current=true]{border-color:var(--oxo-primary);box-shadow:inset 3px 0 0 var(--oxo-primary);background:color-mix(in srgb,var(--oxo-primary) 10%,var(--oxo-background))}
.a-run-card>.a-sign,.a-run-card>.a-spin{margin-top:3px}
.a-run-card-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere}
.a-run-card-top{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:2px 12px}
.a-run-card-title{min-width:0;font-size:calc(14rem / 13);font-weight:600}
.a-run-card-state{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 8px}
.a-progress{display:flex;gap:2px;margin-top:4px}
.a-progress>*{flex:1;min-width:0;height:4px;border-radius:2px;background:var(--oxo-border)}
.a-progress>.t-success{background:var(--oxo-muted-foreground)}
.a-progress>.t-accent{background:var(--oxo-primary)}
.a-progress>.t-danger{background:var(--oxo-destructive)}
.a-failed-list{display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.a-failed-list>.a-error{align-self:stretch}
.a-wait{display:flex;align-items:center;gap:8px;padding:28px 14px;font-size:1rem;color:var(--oxo-muted-foreground)}
.a-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:40px 24px;text-align:center}
.a-empty-title{font-size:calc(15rem / 13);font-weight:600}
.a-empty-hint{max-width:440px;font-size:1rem;line-height:1.45;color:var(--oxo-muted-foreground)}
.a-error{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:10px;border:1px solid var(--oxo-destructive);color:var(--oxo-destructive);font-size:calc(14rem / 13);line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
@media (max-width:899px){.a-page{padding-bottom:24px}}
@media (max-width:899px){.a-runs-page{padding:0}}
@media (max-width:799px){
.a-runs-page,.a-runs-page.a-run-open{display:block;overflow-y:auto}
.a-run-list,.a-run-pane{overflow:visible}
.a-run-open>.a-run-list{display:none}
.a-sheet{padding-left:16px;padding-right:16px}
}
.a-page.a-runs-page[hidden]{display:none}
.a-error-text{white-space:pre-wrap}
.a-btn[hidden]{display:none}
.t-banner{flex:none!important;padding:8px 16px;border-bottom:1px solid var(--oxo-destructive);color:var(--oxo-destructive);overflow-wrap:anywhere}
.t-banner[hidden]{display:none}
.a-content{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px}
@media (max-width:899px){.a-content{flex:none}}
`,
	`
.a-run-pane{padding:12px 24px 32px;display:flex;flex-direction:column;gap:16px;border-left:1px solid var(--oxo-border);background:color-mix(in srgb,var(--oxo-card) 64%,var(--oxo-background))}
.a-run-pane>*{flex-shrink:0}
.a-run-out{display:flex;align-items:center;justify-content:space-between;gap:8px}
.a-btn.a-run-back{display:none}
@media (max-width:799px){
.a-run-pane{padding:12px 16px 24px;border-left:0;background:none}
.a-btn.a-run-back{display:inline-flex}
.a-x.a-run-close,.a-run-kind{display:none}
}
.a-run-head{display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px 16px}
.a-run-titles{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:4px}
.a-title{margin:0;display:flex;align-items:center;gap:8px;font-size:calc(15rem / 13);font-weight:600;overflow-wrap:anywhere}
.a-title:focus-visible{outline-offset:3px;border-radius:2px}
.a-title .a-mark{font-weight:400}
.a-meta{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);font-variant-numeric:tabular-nums}
.a-acts{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.a-acts-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.a-facts{border-block:1px solid var(--oxo-border);font-size:1rem}
.a-fact{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 12px;padding:10px 0}
.a-fact+.a-fact{border-top:1px solid var(--oxo-border)}
.a-fact-label{flex:0 0 32%}
.a-fact-label,.a-fact-hint{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.a-fact-value{font-weight:600;min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.a-notice{font-size:calc(12rem / 13);line-height:1.45;color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.a-fail{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:10px;border:1px solid var(--oxo-destructive);color:var(--oxo-destructive);font-size:1rem;line-height:1.45;overflow-wrap:anywhere;white-space:pre-wrap}
.a-rows{display:flex;flex-direction:column;padding:4px 0}
.a-point{overflow-wrap:anywhere;white-space:pre-wrap;line-height:1.45}
.a-point .a-meta{white-space:normal}
.a-empty-row{padding:10px 14px;font-size:1rem;color:var(--oxo-muted-foreground)}
.a-done{padding:12px 14px;border-radius:10px;border:1px solid var(--oxo-border);font-size:1rem;line-height:1.45;overflow-wrap:anywhere}
`,
	`
.a-x:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:2px}
.a-scrim{position:fixed;inset:0;background:color-mix(in srgb,var(--oxo-background) 70%,transparent);display:flex;align-items:center;justify-content:center;z-index:50}
.a-dialog{width:min(1120px,calc(100vw - 32px));height:min(820px,calc(100vh - 32px));display:flex;flex-direction:column;background:var(--oxo-background);border:1px solid var(--oxo-border);border-radius:14px;overflow:hidden}
.a-dlg-head{display:flex;align-items:center;gap:12px;padding:14px 16px 12px 24px;border-bottom:1px solid var(--oxo-border)}
.a-dlg-head h2{flex-grow:1;min-width:0;margin:0;font-size:calc(15rem / 13);font-weight:600}
.a-dialog .a-card-head{align-items:center;min-height:44px;box-sizing:border-box;padding:6px 10px 6px 14px}
.a-dlg-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 24px;border-top:1px solid var(--oxo-border);background:var(--oxo-card)}
.a-foot-text{flex:1 1 200px;min-width:0;font-size:1rem;color:var(--oxo-muted-foreground)}
.a-foot-text.bad,.a-bad-text{color:var(--oxo-destructive)}
.a-hint{font-size:calc(12rem / 13);line-height:1.45;color:var(--oxo-muted-foreground)}
.a-grow{flex-grow:1}
.a-note{display:flex;align-items:center;gap:8px;font-size:1rem;color:var(--oxo-muted-foreground)}
.a-result{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:10px;border:1px solid var(--oxo-border);font-size:1rem;line-height:1.5;overflow-wrap:anywhere}
.a-result.bad{border-color:var(--oxo-destructive);color:var(--oxo-destructive)}
.a-grip{all:unset;box-sizing:border-box;width:24px;height:32px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;color:var(--oxo-muted-foreground);cursor:grab;touch-action:none;user-select:none;letter-spacing:-2px}
.a-grip:hover{background:var(--oxo-muted);color:var(--oxo-foreground)}
.a-grip:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px;color:var(--oxo-foreground)}
.a-x{all:unset;box-sizing:border-box;width:28px;height:28px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;font-size:calc(16rem / 13);color:var(--oxo-muted-foreground);cursor:pointer}
.a-x:hover{background:var(--oxo-muted);color:var(--oxo-foreground)}
.a-x:disabled{opacity:.4;cursor:default}
@media (max-width:639px){
.a-dlg-head{padding:10px 8px 10px 16px}
.a-dlg-foot{padding-left:16px;padding-right:16px}
}
.a-switch{display:inline-flex;align-items:center;gap:8px;min-height:24px;font-size:1rem;cursor:pointer}
.a-switch input{width:14px;height:14px;margin:0;accent-color:var(--oxo-primary)}
.a-switch input:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-select{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font:inherit;font-size:1rem}
.a-select:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
`,
	`
.a-offer-col{display:flex;flex-direction:column;gap:16px;overflow-y:auto;box-sizing:border-box;padding:0 12px 12px;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);scroll-padding-top:58px}
.a-offer-col>*{flex-shrink:0}
.a-search-bar{position:sticky;top:0;z-index:1;margin:0 -4px;padding:12px 4px 8px;background:var(--oxo-card)}
.a-search{box-sizing:border-box;width:100%;height:30px;padding:0 10px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font:inherit;font-size:1rem}
.a-search:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-group{display:flex;flex-direction:column}
.a-group-head{display:flex;align-items:baseline;gap:8px;padding:0 8px 6px}
.a-line.a-offer{padding:0 4px 0 8px;border-radius:6px}
.a-offer-hit{flex:1;min-width:0;align-self:stretch;display:flex;align-items:center;gap:8px;cursor:pointer}
.a-offer:hover{background:var(--oxo-accent)}
.a-read-btn{all:unset;box-sizing:border-box;width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;color:var(--oxo-muted-foreground);cursor:pointer}
.a-read-btn:hover{background:var(--oxo-muted);color:var(--oxo-foreground)}
.a-read-btn.on{background:var(--oxo-primary);color:var(--oxo-primary-foreground,var(--oxo-background))}
.a-read-btn:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px;color:var(--oxo-foreground)}
.a-offer.on{background:var(--oxo-muted)}
.a-offer.k-parent .a-line-title{font-weight:600}
.a-offer.k-child{padding-left:30px}
.a-offer input{flex:none;width:14px;height:14px;margin:0;accent-color:var(--oxo-primary)}
.a-offer input:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-offer .a-quiet{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.a-offer:hover .a-mark,.a-offer:focus-within .a-mark{display:none}
.a-offer-note{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:12px 8px;font-size:1rem;line-height:1.45;color:var(--oxo-muted-foreground)}
`,
	`
.a-card-body{display:flex;flex-direction:column;gap:10px;padding:10px 14px 12px}
.a-card-bar{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;padding:8px 14px;border-bottom:1px solid var(--oxo-border)}
.a-dropped summary{cursor:pointer;border-radius:4px}
.a-dropped summary:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:2px}
.a-dropped ul{margin:4px 0 0;padding-left:18px}
.a-picked{display:flex;flex-direction:column;list-style:none;margin:0;padding:0}
.a-pick-box+.a-pick-box{border-top:1px solid var(--oxo-border)}
.a-pick-box{display:flex;flex-direction:column}
.a-line.a-pick{gap:6px;min-height:36px;padding:0 8px 0 2px;border-left:3px solid transparent}
.a-pick.drag{border-left-color:var(--oxo-primary);background:var(--oxo-muted)}
.a-pick.bad{border-left-color:var(--oxo-destructive)}
.a-pick:hover .a-mark,.a-pick:focus-within .a-mark{display:none}
.a-pick-acts{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:4px;flex:0 1 auto;min-width:0}
.a-pick-acts .a-id{min-width:0;margin-right:4px;overflow:hidden;text-overflow:ellipsis}
.a-pick-acts .a-chip,.a-pick-acts .a-x{flex:none}
.a-pick-why{padding:0 14px 8px 59px;font-size:calc(12rem / 13);line-height:1.45;color:var(--oxo-destructive);overflow-wrap:anywhere}
.a-chip{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:999px;font-size:calc(12rem / 13);border:1px solid var(--oxo-border);color:var(--oxo-foreground);cursor:pointer}
.a-chip:hover{background:var(--oxo-accent)}
.a-chip:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-chip[aria-pressed=false]{color:var(--oxo-muted-foreground);border-style:dashed}
.a-pick-acts .a-chip[aria-pressed=false]{text-decoration:line-through}
.a-drop-empty{display:flex;flex-direction:column;gap:4px;padding:20px 16px;text-align:center;font-size:1rem;line-height:1.45;color:var(--oxo-muted-foreground)}
.a-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}
.a-field{display:flex;flex-direction:column;gap:4px;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.a-field input{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font-family:ui-monospace,monospace;font-size:calc(12rem / 13)}
.a-field input:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-field input:disabled{opacity:.5}
.a-pre{display:flex;gap:10px;align-items:flex-start;font-size:1rem;line-height:1.4}
.a-pre-mark{flex:none;width:14px;text-align:center;font-weight:600}
.a-pre-mark.ok{color:var(--oxo-muted-foreground)}
.a-pre-mark.bad{color:var(--oxo-destructive)}
.a-pre-text{display:flex;flex-direction:column;gap:4px;flex-grow:1;min-width:0}
.a-pre-why{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.a-pre-sum{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px}
.a-start-run{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:1px solid var(--oxo-border);border-radius:8px;background:var(--oxo-background)}
.a-start-run-head{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:2px 12px;overflow-wrap:anywhere}
.a-start-run-head code{font-family:ui-monospace,monospace;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.a-start-items{margin:0;padding-left:22px;font-size:1rem;line-height:1.5;overflow-wrap:anywhere}
@media (max-width:639px){
.a-form{grid-template-columns:minmax(0,1fr)}
}
`,
	`
.a-compose-page{display:block;padding:0}
.a-compose-page[hidden]{display:none}
.a-compose-page:focus{outline:none}
.a-sheet.a-compose-sheet{max-width:1040px}
.a-compose-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;min-height:var(--t-head-row);padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--oxo-border)}
.a-compose-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px;align-items:start}
.a-compose-cols>.a-offer-col,.a-compose-cols>.a-read{max-height:max(320px,60vh)}
.a-starts{display:flex;flex-direction:column}
.a-compose-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.a-read{box-sizing:border-box;min-width:0;display:flex;flex-direction:column;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);overflow:hidden}
.a-read:focus{outline:none}
.a-read:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-read-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 14px;border-bottom:1px solid var(--oxo-border)}
.a-read-titles{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:2px}
.a-read-title{margin:0;font-size:calc(14rem / 13);font-weight:600;line-height:1.4;overflow-wrap:anywhere}
.a-read-info{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.a-read-body{flex:1;min-height:0;overflow-y:auto;padding:14px 14px 20px;display:flex;flex-direction:column;gap:12px}
.a-read-body>*{flex-shrink:0}
.a-read-detail{font-family:ui-monospace,monospace;font-size:calc(12rem / 13);overflow-wrap:anywhere}
.a-btn.a-read-back{display:none}
@media (max-width:700px){
.a-compose-cols{grid-template-columns:minmax(0,1fr)}
.a-compose-cols>.a-offer-col{max-height:50vh}
.a-reading>.a-offer-col{display:none}
.a-btn.a-read-back{display:inline-flex}
.a-btn.a-read-close{display:none}
}
`,
	`
.a-md{display:flex;flex-direction:column;gap:10px;font-size:1rem;line-height:1.55;color:var(--oxo-foreground);overflow-wrap:anywhere}
.a-md>*{margin:0}
.a-md h1,.a-md h2,.a-md h3,.a-md h4,.a-md h5,.a-md h6{margin:6px 0 0;font-size:1rem;font-weight:600;line-height:1.4}
.a-md h1{font-size:calc(15rem / 13)}
.a-md h2{font-size:calc(14rem / 13)}
.a-md>:first-child{margin-top:0}
.a-md ul,.a-md ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:2px}
.a-md li.task{list-style:none;margin-left:-20px;display:flex;gap:6px}
.a-md .a-md-box{flex:none;width:16px;color:var(--oxo-muted-foreground)}
.a-md .a-md-box.done{color:var(--oxo-primary)}
.a-md code{font-family:ui-monospace,monospace;font-size:calc(12rem / 13);padding:1px 2px;border-radius:3px;background:var(--oxo-muted)}
.a-md pre{padding:10px 12px;border-radius:8px;background:var(--oxo-muted);overflow-x:auto;white-space:pre}
.a-md pre code{padding:0;background:none}
.a-md blockquote{padding-left:12px;border-left:3px solid var(--oxo-border);color:var(--oxo-muted-foreground)}
.a-md hr{width:100%;border:0;border-top:1px solid var(--oxo-border)}
.a-md table{border-collapse:collapse;font-size:calc(12rem / 13);display:block;overflow-x:auto}
.a-md td{padding:4px 8px;border:1px solid var(--oxo-border);vertical-align:top}
.a-md tr:first-child td{font-weight:600}
`
].join("");
// src/host/plugin-ui/runs/compose-offer.ts
const TONE = {
	quiet: "a-mark",
	accent: "a-mark accent",
	danger: "a-mark danger"
};
const SVG_NS = "http://www.w3.org/2000/svg";
/** A page with lines, 16 px, in the text color. */
function pageIcon() {
	const icon = document.createElementNS(SVG_NS, "svg");
	icon.setAttribute("viewBox", "0 0 16 16");
	icon.setAttribute("width", "16");
	icon.setAttribute("height", "16");
	icon.setAttribute("aria-hidden", "true");
	const path = document.createElementNS(SVG_NS, "path");
	path.setAttribute("d", "M4 1.5h5.5L13 5v9.5H4zM9.5 1.5V5H13M6 8h5M6 10.5h5M6 13h3");
	path.setAttribute("fill", "none");
	path.setAttribute("stroke", "currentColor");
	path.setAttribute("stroke-width", "1.2");
	path.setAttribute("stroke-linejoin", "round");
	icon.append(path);
	return icon;
}
/** "Read" beside the box's label, not in it: a press opens the text and leaves the selection alone. */
function readButton(offer, reading, act) {
	const read = button(reading === offer.id ? "a-read-btn on" : "a-read-btn", () => act.read(offer.id, offer.title));
	read.append(pageIcon());
	read.dataset.key = `read:${offer.id}`;
	read.setAttribute("aria-label", texts.compose.read.open(offer.title));
	read.title = texts.compose.read.open(offer.title);
	if (reading === offer.id) read.setAttribute("aria-current", "true");
	return read;
}
/** One offer on one line: box, title, its id on hover, its one mark and, but for a feature, "Read". */
function offerLine(offer, reading, act) {
	const check = document.createElement("input");
	check.type = "checkbox";
	check.checked = offer.chosen === "all";
	check.indeterminate = offer.chosen === "some";
	check.dataset.key = `offer:${offer.id}`;
	check.addEventListener("change", () => act.choose(offer.ids));
	const title = el("span", "a-line-title", offer.title);
	title.title = offer.title;
	const hit = el("label", "a-offer-hit", check, title, el("span", "a-quiet", offer.id), el("span", "a-line-grow"), ...offer.mark === null ? [] : [el("span", TONE[offer.mark.tone], offer.mark.text)]);
	const on = offer.chosen === "none" ? "" : " on";
	return el("div", `a-line a-offer k-${offer.kind}${on}`, hit, ...offer.kind === "parent" ? [] : [readButton(offer, reading, act)]);
}
/** The search over the offer. Esc empties a filled field before it leaves the page. */
function searchField(query, act) {
	const c = texts.compose;
	const input = document.createElement("input");
	input.type = "search";
	input.className = "a-search";
	input.value = query;
	input.placeholder = c.search;
	input.dataset.key = "search";
	input.setAttribute("aria-label", c.searchLabel);
	input.addEventListener("input", () => act.search(input.value));
	input.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || input.value === "") return;
		event.stopPropagation();
		act.search("");
	});
	return input;
}
function offerCol(view, state, act) {
	const c = texts.compose;
	const search = searchField(state.query, act);
	const col = el("section", "a-offer-col", el("div", "a-search-bar", search));
	col.setAttribute("aria-label", c.offerLabel);
	if (view.offerNote !== null) {
		const note = el("div", "a-offer-note", el("span", "", view.offerNote.text));
		if (view.offerNote.clear) {
			const clear = button("a-btn secondary sm", () => {
				search.focus();
				act.search("");
			}, c.clearSearch);
			clear.dataset.key = "clear-search";
			note.append(clear);
		}
		col.append(note);
	}
	for (const group of view.groups) {
		const node = el("div", "a-group", el("div", "a-group-head", el("span", "a-eyebrow", group.name), el("span", "a-num", String(group.count))), ...group.offers.map((offer) => offerLine(offer, state.reading, act)));
		node.setAttribute("role", "group");
		node.setAttribute("aria-label", group.name);
		col.append(node);
	}
	return col;
}
// src/host/plugin-ui/runs/compose-picks.ts
function cardHead(title, ...rest) {
	return el("div", "a-card-head", el("span", "a-eyebrow", title), ...rest);
}
/** A step after the first, pressed while the row gets it. */
function chip(pick, step, on, host, act) {
	const node = button("a-chip", () => act.change(toggleStep(host.compose, step, pick.id)), step);
	node.dataset.key = `chip:${step}:${pick.id}`;
	node.setAttribute("aria-pressed", String(on));
	node.setAttribute("aria-label", texts.compose.chipLabel(step, pick.title));
	return node;
}
function grip(pick, index, host, act) {
	const node = el("button", "a-grip", "⋮⋮");
	node.type = "button";
	node.dataset.key = `grip:${pick.id}`;
	node.setAttribute("aria-label", texts.compose.grip(pick.title));
	node.addEventListener("keydown", (event) => {
		if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
		event.preventDefault();
		const to = index + (event.key === "ArrowUp" ? -1 : 1);
		act.change({
			...host.compose,
			ids: move(host.compose.ids, index, to)
		});
	});
	node.addEventListener("pointerdown", (event) => {
		event.preventDefault();
		node.focus();
		host.drag = pick.id;
		act.draw();
	});
	return node;
}
function pickRow(pick, index, host, act) {
	const c = texts.compose;
	const remove = button("a-x", () => {
		const row = remove.closest("li");
		(row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector(".a-x")?.focus();
		act.change(toggle(host.compose, pick.id));
	}, "×");
	remove.dataset.key = `remove:${pick.id}`;
	remove.setAttribute("aria-label", c.remove(pick.title));
	const title = el("span", "a-line-title", pick.title);
	title.title = pick.title;
	const row = el("li", "a-pick-box", el("div", [
		"a-line a-pick",
		host.drag === pick.id ? "drag" : "",
		pick.why === null ? "" : "bad"
	].filter(Boolean).join(" "), grip(pick, index, host, act), el("span", "a-pos", String(pick.pos)), title, el("span", "a-line-grow"), ...pick.mark === null ? [] : [el("span", "a-mark", pick.mark)], el("span", "a-quiet a-pick-acts", el("span", "a-id", pick.id), ...pick.chips.map(({ step, on }) => chip(pick, step, on, host, act)), remove)), ...pick.why === null ? [] : [el("span", "a-pick-why", pick.why)]);
	row.dataset.pick = pick.id;
	return row;
}
/** "Steps per work item:" with one button per step after the first, above the list. */
function stepBar(view, host, act) {
	if (view.picks.length === 0 || view.stepButtons.length === 0) return [];
	const buttons = view.stepButtons.map(({ key, steps, label, action, all }) => {
		const flip = button("a-chip", () => act.change(toggleStepsAll(host.compose, steps)), label);
		flip.dataset.key = `all:${key}`;
		flip.setAttribute("aria-pressed", String(all));
		flip.setAttribute("aria-label", `${label}. ${action}`);
		flip.title = action;
		return flip;
	});
	return [el("div", "a-card-bar", el("span", "a-hint", texts.compose.stepsPerItem), ...buttons)];
}
/** The ids of the last start that are gone, counted in one line that opens to list them. */
function droppedBar(dropped, host) {
	if (dropped === null) return [];
	const list = el("ul", "", ...dropped.ids.map((id) => el("li", "", id)));
	const details = document.createElement("details");
	details.className = "a-dropped a-hint";
	const summary = el("summary", "", dropped.text);
	summary.dataset.key = "dropped";
	details.append(summary, list);
	details.open = host.droppedOpen;
	details.addEventListener("toggle", () => {
		host.droppedOpen = details.open;
	});
	return [el("div", "a-card-bar", details)];
}
function picksCard(view, host, act) {
	const c = texts.compose;
	const head = cardHead(c.picksTitle, el("span", "a-num", String(view.picks.length)), el("span", "a-grow"));
	if (view.picks.length > 0) head.append(el("span", "a-hint", c.reorderHint));
	const list = el("ol", "a-picked", ...view.picks.map((pick, index) => pickRow(pick, index, host, act)));
	list.setAttribute("aria-label", c.picksOrder);
	const empty = el("div", "a-drop-empty", el("span", "", c.noPicksTitle), el("span", "a-hint", c.noPicksHint));
	const card = el("section", "a-card", head, ...droppedBar(view.dropped, host), ...stepBar(view, host, act), view.picks.length === 0 ? empty : list);
	card.setAttribute("aria-label", c.picksTitle);
	return card;
}
/** The choice of the pipeline with its steps, and whether the run gets a worktree. */
function pipelineCard(view, pipelines, host, act) {
	const c = texts.compose;
	const select = document.createElement("select");
	select.className = "a-select";
	select.dataset.key = "pipeline";
	select.setAttribute("aria-label", c.pipelineLabel);
	for (const name of pipelines) select.append(new Option(name, name));
	select.value = host.compose.pipeline;
	select.addEventListener("change", () => act.pickPipeline(select.value));
	const worktree = document.createElement("input");
	worktree.type = "checkbox";
	worktree.checked = host.compose.worktree;
	worktree.dataset.key = "worktree";
	worktree.addEventListener("change", () => act.change({
		...host.compose,
		worktree: worktree.checked
	}));
	const body = el("div", "a-card-body", select, ...view.steps.length === 0 ? [] : [el("span", "a-hint", c.steps(view.steps))], el("label", "a-switch", worktree, c.worktree), el("span", "a-hint", c.worktreeHint), ...host.compose.worktree ? parallelSwitch(host, act) : []);
	return el("section", "a-card", cardHead(c.pipelineTitle), body);
}
/** The switch "Parallel", offered only with a worktree: each parallel run needs one. */
function parallelSwitch(host, act) {
	const c = texts.compose;
	const box = document.createElement("input");
	box.type = "checkbox";
	box.checked = host.compose.parallel;
	box.dataset.key = "parallel";
	box.addEventListener("change", () => act.change({
		...host.compose,
		parallel: box.checked
	}));
	return [el("label", "a-switch", box, c.parallel), el("span", "a-hint", c.parallelHint)];
}
function paramsCard(view, host, act) {
	const c = texts.compose;
	const flip = button("a-btn ghost sm", () => {
		host.paramsOpen = !host.paramsOpen;
		act.draw();
	}, host.paramsOpen ? c.collapse : c.change);
	flip.dataset.key = "params";
	flip.setAttribute("aria-expanded", String(host.paramsOpen));
	const summary = view.tags.length === 0 ? el("span", "a-hint", c.noTags) : el("div", "a-tags", ...view.tags.map((tag) => el("span", "a-tag", tag)));
	const head = cardHead(c.paramsTitle, ...host.paramsOpen ? [] : [summary], el("span", "a-grow"), flip);
	if (!host.paramsOpen) return el("section", "a-card", head);
	const input = document.createElement("input");
	input.type = "text";
	input.inputMode = "numeric";
	input.value = host.compose.max;
	input.dataset.key = "max";
	input.addEventListener("input", () => act.typed(input.value));
	return el("section", "a-card", head, el("div", "a-card-body", el("div", "a-form", el("label", "a-field", el("span", "", c.max), input)), ...setupsPart(view.setups, host, act)));
}
/** Model and effort of each step for this run, the fix step last; nothing while the pipeline is unknown. */
function setupsPart(rows, host, act) {
	if (rows.length === 0) return [];
	const c = texts.compose;
	const line = (row) => el("li", "sd-step sd-step-setup", el("div", "sd-step-head", el("span", "sd-step-name", row.kind === "fix" ? texts.start.fixStep(row.id) : row.id), agentLogo(row.agent), el("span", "", texts.agentName(row.agent))), setupFields(row, (setup) => act.change(typeSetup$1(host.compose, row.id, setup))));
	const list = el("ol", "sd-steps", ...rows.map(line));
	list.setAttribute("aria-label", c.setupsTitle);
	return [el("div", "sd-section", el("span", "a-eyebrow", c.setupsTitle), list, el("span", "a-hint", c.setupsHint))];
}
// src/host/plugin-ui/runs/compose-preview.ts
/** The card, or nothing while there is nothing to start and nothing to check. */
function previewCard(starts, pre, host, act) {
	if (starts.kind === "none" && pre.kind === "none") return [];
	const c = texts.compose;
	const runs = starts.kind === "runs" ? starts : null;
	return [el("section", "a-card", el("div", "a-card-head", el("h3", "a-eyebrow", c.previewTitle), ...runs === null ? [] : [el("span", "a-num", runs.count)]), el("div", "a-card-body", ...runs === null ? [] : runs.runs.map(runBox), ...conditions(starts, pre, host, act), ...runs === null || runs.unreviewed === null ? [] : [unreviewedNote(runs.unreviewed)]))];
}
function runBox(run) {
	const items = el("ol", "a-start-items", ...run.items.map((item) => el("li", "", item)));
	items.setAttribute("aria-label", texts.compose.runItems(run.title));
	return el("div", "a-start-run", el("div", "a-start-run-head", el("strong", "", run.title), el("code", "", run.place)), items);
}
/** What holds the start: the check is out, it failed, or its conditions, the missing ones always. */
function conditions(starts, pre, host, act) {
	const c = texts.compose;
	if (starts.kind === "checking" || pre.kind === "checking") return [loadingNote(c.checking)];
	const causes = new Set([starts, pre].flatMap((view) => view.kind === "bad" ? [view.text] : []));
	return [...causes.size === 0 ? [] : [failedCheck([...causes], act)], ...pre.kind === "list" ? conditionRows(pre, host, act) : []];
}
function failedCheck(causes, act) {
	const again = keyed$1(button("a-btn secondary sm", act.checkAgain, texts.compose.checkAgain), "check-again");
	const box = el("div", "a-result bad", ...causes.map((cause) => el("span", "", cause)), el("div", "", again));
	box.setAttribute("role", "alert");
	return box;
}
/** The missing conditions with cause and next step, then the met ones in a line that opens them. */
function conditionRows(pre, host, act) {
	const c = texts.compose;
	const missing = pre.missing.map(preRow);
	if (pre.metText === null) return missing;
	const flip = keyed$1(button("a-btn ghost sm", () => {
		host.preOpen = !host.preOpen;
		act.draw();
	}, host.preOpen ? c.preHide : c.preShow), "pre-open");
	flip.setAttribute("aria-expanded", String(host.preOpen));
	const met = el("div", "a-pre-sum a-hint", el("span", "a-pre-mark ok", "✓"), el("span", "", `${c.preTitle}: ${pre.metText}`), flip);
	return [
		...missing,
		met,
		...host.preOpen ? pre.met.map(preRow) : []
	];
}
function preRow(row) {
	const c = texts.compose;
	const mark = el("span", row.ok ? "a-pre-mark ok" : "a-pre-mark bad", row.ok ? "✓" : "✕");
	mark.setAttribute("role", "img");
	mark.setAttribute("aria-label", row.ok ? c.preOk : c.preMissing);
	const text = el("div", "a-pre-text", el("span", "", row.label));
	if (row.reason !== null) text.append(el("span", "a-pre-why", row.reason));
	return el("div", "a-pre", mark, text);
}
/** Says who works unchecked; it does not hold the start. */
function unreviewedNote(text) {
	const mark = el("span", "a-pre-mark", "!");
	mark.setAttribute("aria-hidden", "true");
	return el("div", "a-pre a-hint", mark, el("span", "a-pre-text", text));
}
// src/host/plugin-ui/runs/model.ts
/** Whether a run of the list names its state beside its sign: only while it runs or when it failed. */
const loud = (tone) => tone === "accent" || tone === "danger";
/** Whether a task names its state beside its sign: whenever it did not end well. */
const deviates = (tone) => tone !== "success";
/**
* A run runs while its coordinator's terminal is open: between a completed verify and the fix
* round `run advance` adds, every task is completed. With the terminal closed it is finished when
* every task completed, else stopped.
*/
function runState(now) {
	if (now.kind === "unreadable") return {
		state: "unreadable",
		tone: "danger"
	};
	if (now.kind === "unknown") return {
		state: "unknown",
		tone: "warning"
	};
	if (!now.coordinatorClosed) return {
		state: "running",
		tone: "accent"
	};
	return allCompleted(now.tasks) ? {
		state: "finished",
		tone: "success"
	} : {
		state: "stopped",
		tone: "warning"
	};
}
const allCompleted = (tasks) => tasks.length > 0 && tasks.every((task) => task.state === "completed");
/**
* A run's name: the title of its one item, or of the deepest ancestor all its items share with
* their count, else the first item and how many more. An id without a known title stands as it is.
*/
function runTitle(ids, titles, texts) {
	const name = (id) => Object.hasOwn(titles, id) ? titles[id] : id;
	const [first, ...more] = ids;
	if (first === void 0) throw new Error("runTitle: a run names at least one id; a bug in the run index, report it");
	if (more.length === 0) return name(first);
	const [head = [], ...others] = ids.map((id) => id.split("/"));
	const shared = [];
	for (const [index, part] of head.slice(0, -1).entries()) {
		if (!others.every((o) => index < o.length - 1 && o[index] === part)) break;
		shared.push(part);
	}
	return shared.length === 0 ? texts.runs.runMixed(name(first), more.length) : texts.runs.runUnder(name(shared.join("/")), ids.length);
}
/** An ISO time in the reader's time zone, as the language writes date and time. */
function startLabel(start, texts) {
	const at = new Date(start);
	if (Number.isNaN(at.getTime())) return start;
	const two = (n) => String(n).padStart(2, "0");
	return texts.runs.dateTime({
		year: String(at.getFullYear()),
		month: two(at.getMonth() + 1),
		day: two(at.getDate()),
		time: `${two(at.getHours())}:${two(at.getMinutes())}`
	});
}
function taskRow$1(task, index, run, titles, texts) {
	const item = run.items.find((id) => task.title.startsWith(`${id} `));
	const label = item === void 0 ? task.title : `${item} · ${task.title.slice(item.length + 1)}`;
	const { state, tone } = taskState(task);
	return {
		pos: index + 1,
		label,
		title: item === void 0 ? null : titles[item] ?? null,
		state: texts.runs.task[state],
		tone
	};
}
function taskState(task) {
	if (task.state === "completed") return {
		state: "done",
		tone: "success"
	};
	if (task.state === "failed") return {
		state: "failed",
		tone: "danger"
	};
	return task.worker === null ? {
		state: "waiting",
		tone: "neutral"
	} : {
		state: "running",
		tone: "accent"
	};
}
function mergeOf(run) {
	const { now } = run;
	if (!run.worktree || run.merged || now.kind !== "known") return null;
	if (!allCompleted(now.tasks)) return null;
	return now.coordinatorClosed ? "offered" : "close-terminal";
}
function noticeOf(run, texts) {
	switch (run.now.kind) {
		case "known": return null;
		case "unknown": return texts.runs.runUnknown(run.runId);
		case "unreadable": return texts.runs.runUnreadable(run.now.cause);
	}
}
function detailOf(run, titles, texts) {
	const t = texts.runs;
	const tasks = run.now.kind === "known" ? run.now.tasks.map((task, index) => taskRow$1(task, index, run, titles, texts)) : [];
	const done = tasks.filter((task) => task.tone === "success").length;
	return {
		runId: run.runId,
		coordinator: run.now.kind === "known" && !run.now.coordinatorClosed ? run.coordinator : null,
		tasks,
		facts: [
			{
				label: t.tasksLabel,
				value: t.doneOf(done, tasks.length),
				hint: t.tasksHint
			},
			{
				label: t.pipelineLabel,
				value: run.pipeline,
				hint: t.coordinatorHint
			},
			{
				label: t.placeLabel,
				value: run.worktree ? t.inWorktree : t.inCheckout,
				hint: run.merged ? t.merged : ""
			},
			{
				label: t.runLabel,
				value: run.runId,
				hint: t.runHint
			}
		],
		notice: noticeOf(run, texts),
		merge: mergeOf(run)
	};
}
function progressOf(tasks) {
	return {
		current: (tasks.find((task) => task.tone === "accent") ?? tasks.find((task) => task.tone === "neutral"))?.label ?? null,
		done: tasks.filter((task) => task.tone === "success").length,
		tasks: tasks.map((task) => task.tone)
	};
}
function row(run, titles, texts, now) {
	const entry = {
		runId: run.runId,
		title: runTitle(run.items, titles, texts),
		tooltip: [...run.items, run.runId].join("\n"),
		start: startLabel(run.started, texts)
	};
	if (now === void 0) return {
		...entry,
		kind: "loading",
		state: texts.runs.loadingStatus
	};
	const { state, tone } = runState(now);
	const merged = run.merged || now.kind === "known" && now.merged === true;
	const detail = detailOf({
		...run,
		now,
		merged
	}, titles, texts);
	return {
		...entry,
		kind: "ready",
		state: merged ? texts.runs.merged : texts.runs.state[state],
		tone: merged ? "success" : tone,
		progress: state === "running" && !merged ? progressOf(detail.tasks) : null,
		detail
	};
}
/**
* The two groups of the list, each in the order of `rows`. A run counts as running only once the
* runner said so; `reading` tells that a run of the lower group still waits for that answer.
*/
function runGroups(rows) {
	const runs = (row) => row.kind === "ready" && row.progress !== null;
	return {
		running: rows.filter(runs),
		finished: rows.filter((row) => !runs(row)),
		reading: rows.some((row) => row.kind === "loading")
	};
}
/** The worker answers the runs newest first; the page keeps that order. */
function pageView(answer, texts, statuses) {
	if (answer.kind === "error") return {
		kind: "error",
		message: answer.cause
	};
	const rows = answer.runs.map((run) => row(run, answer.titles, texts, statuses.get(run.runId)));
	if (rows.length === 0) return { kind: "empty" };
	return {
		kind: "runs",
		rows,
		notice: answer.titlesError === null ? null : texts.runs.titlesUnreadable(answer.titlesError)
	};
}
/** The event with what it concerns, so the same hook reads apart across items and steps. */
function eventLabel(event) {
	return [
		event.event,
		..."feature" in event ? [event.feature] : [],
		..."item" in event ? [event.item] : [],
		..."step" in event ? [event.step] : []
	].join(" · ");
}
function hookActionRow(entry, texts) {
	const t = texts.runs;
	const command = "command" in entry.action;
	const outcome = [];
	if (entry.status === "failed") {
		if (command) outcome.push(t.actionExit(entry.exitCode));
		outcome.push(entry.output);
	}
	if (entry.status === "aborted") outcome.push(command ? t.abortedAction : t.abortedAgentHook);
	return {
		status: t.actionStatus[entry.status],
		event: eventLabel(entry.event),
		action: "command" in entry.action ? entry.action.command : `${entry.action.agent} · ${entry.action.prompt}`,
		outcome
	};
}
function mergeNote(answer, texts) {
	const t = texts.runs;
	switch (answer.kind) {
		case "merged": return {
			failed: false,
			title: t.mergeDone(answer.branch, answer.base),
			message: ""
		};
		case "conflict": return {
			failed: true,
			title: t.conflict(answer.branch, answer.base),
			message: [...answer.files, t.conflictNext(answer.base)].join("\n")
		};
		case "refused": return {
			failed: true,
			title: t.actionFailed(t.merge),
			message: answer.cause
		};
	}
}
/**
* Sends the request of the button `key` unless one of that button is still out: `pending` holds
* the keys whose request is out, `changed` redraws when `key` comes and goes. Answers false for a
* refused second click; an error of `send` frees the key and goes on to the caller.
*/
async function once(pending, key, changed, send) {
	if (pending.has(key)) return false;
	pending.add(key);
	changed();
	try {
		await send();
	} finally {
		pending.delete(key);
		changed();
	}
	return true;
}
// src/host/plugin-ui/runs/compose-preview-model.ts
/** What `runs.preview` gets; null while the start takes no item or its cap is invalid. */
function previewRequest(compose) {
	const request = startRequest(compose, [], {});
	if (request === null || request.items.length === 0) return null;
	const { items, worktree, parallel, max } = request;
	return {
		items,
		worktree,
		parallel,
		max
	};
}
/** `answer` is the one for exactly this selection, null while it is out; `steps` those of the pipeline, null while unknown. */
function startPreview({ items, compose, steps, answer }, texts) {
	const c = texts.compose;
	if (previewRequest(compose) === null) return { kind: "none" };
	if (answer === null) return { kind: "checking" };
	if (answer.kind === "error") return {
		kind: "bad",
		text: answer.cause
	};
	const titles = Object.fromEntries(items.map(({ id, title }) => [id, title]));
	const named = (ids) => ids.map((id) => titles[id] ?? id);
	const unreviewed = steps === null ? [] : named(withoutReview(compose, steps));
	return {
		kind: "runs",
		count: c.runCount(answer.runs.length),
		runs: answer.runs.map((run) => ({
			title: runTitle(run.items, titles, texts),
			place: placeText(run, texts),
			items: named(run.items)
		})),
		unreviewed: unreviewed.length === 0 ? null : c.unreviewed(unreviewed)
	};
}
function placeText({ place }, texts) {
	return place.kind === "worktree" ? place.branch : texts.compose.inCheckout(place.branch);
}
/** The items the run takes that get no verify step. */
function withoutReview(compose, steps) {
	const reviews = steps.filter((step) => step.kind === "verify");
	return takenIds(compose).filter((id) => !reviews.some((step) => gets(compose, step, id)));
}
// src/host/plugin-ui/runs/markdown.ts
function inlineNode(inline) {
	switch (inline.kind) {
		case "text": return document.createTextNode(inline.text);
		case "code": return el("code", "", inline.text);
		case "strong": return el("strong", "", inline.text);
	}
}
const inlines = (tag, runs) => el(tag, "", ...runs.map(inlineNode));
/** A task box is a sign with its state as label: the read view changes nothing. */
function itemNode(item) {
	const indent = (node) => {
		if (item.depth > 0) node.style.marginLeft = `${item.depth * 20}px`;
		return node;
	};
	if (item.task === null) return indent(inlines("li", item.inlines));
	const read = texts.compose.read;
	const box = el("span", `a-md-box${item.task === "done" ? " done" : ""}`, item.task === "done" ? "☑" : "☐");
	box.setAttribute("role", "img");
	box.setAttribute("aria-label", item.task === "done" ? read.taskDone : read.taskOpen);
	return indent(el("li", "task", box, inlines("span", item.inlines)));
}
function tableNode(rows) {
	return el("table", "", el("tbody", "", ...rows.map((row) => el("tr", "", ...row.map((cell) => inlines("td", cell))))));
}
function blockNode(block) {
	switch (block.kind) {
		case "heading": return inlines(`h${block.level}`, block.inlines);
		case "paragraph": return inlines("p", block.inlines);
		case "list": return el(block.ordered ? "ol" : "ul", "", ...block.items.map(itemNode));
		case "code": return el("pre", "", el("code", "", block.text));
		case "quote": return inlines("blockquote", block.inlines);
		case "rule": return el("hr", "");
		case "table": return tableNode(block.rows);
	}
}
/** The blocks as one read-only node. */
function markdownNode(blocks) {
	return el("div", "a-md", ...blocks.map(blockNode));
}
// src/host/plugin-ui/runs/markdown-model.ts
const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const TASK = /^\[([ xX])\]\s+(.*)$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const RULE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const ROW = /^\s*\|.*\|\s*$/;
const DIVIDER = /^[\s|:-]+$/;
const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\([^)\s]*\)|<(https?:[^>\s]+)>/g;
/** Group `n` of a match whose pattern always fills it. */
function group$2(match, n) {
	const value = match[n];
	if (value === void 0) throw new Error(`markdown-model: group ${n} of ${match[0]} is empty`);
	return value;
}
/** Splits `text` into code, strong and plain runs; neighbouring plain runs merge. */
function parseInline(text) {
	const out = [];
	const plain = (part) => {
		if (part === "") return;
		const last = out[out.length - 1];
		if (last?.kind === "text") last.text += part;
		else out.push({
			kind: "text",
			text: part
		});
	};
	let at = 0;
	for (const match of text.matchAll(INLINE)) {
		plain(text.slice(at, match.index));
		const [whole, code, strong, label, url] = match;
		if (code !== void 0) out.push({
			kind: "code",
			text: code
		});
		else if (strong !== void 0) out.push({
			kind: "strong",
			text: strong
		});
		else plain(label ?? url ?? whole);
		at = match.index + whole.length;
	}
	plain(text.slice(at));
	return out;
}
/** The lines from `at` on while `keep` holds. */
function takeWhile(lines, at, keep) {
	const out = [];
	for (const line of lines.slice(at)) {
		if (!keep(line)) break;
		out.push(line);
	}
	return out;
}
/** A fenced code block up to its closing fence; an unclosed one runs to the end of the text. */
function readFence(lines, at, fence) {
	const inner = takeWhile(lines, at + 1, (line) => !line.trim().startsWith(fence));
	return {
		block: {
			kind: "code",
			text: inner.join("\n")
		},
		next: at + 2 + inner.length
	};
}
function listItem(indent, text) {
	const depth = Math.floor(indent.replace(/\t/g, "  ").length / 2);
	const task = TASK.exec(text);
	if (task === null) return {
		depth,
		task: null,
		inlines: parseInline(text)
	};
	return {
		depth,
		task: group$2(task, 1) === " " ? "open" : "done",
		inlines: parseInline(group$2(task, 2))
	};
}
/** Items of one kind of list; an indented line that starts no item continues the item above. */
function readList(lines, at, ordered) {
	const raw = [];
	const taken = takeWhile(lines, at, (line) => {
		const item = ITEM.exec(line);
		if (item !== null && /\d/.test(group$2(item, 2)) === ordered) {
			raw.push({
				indent: group$2(item, 1),
				text: group$2(item, 3)
			});
			return true;
		}
		const last = raw[raw.length - 1];
		if (item !== null || last === void 0 || !/^\s+\S/.test(line)) return false;
		last.text += ` ${line.trim()}`;
		return true;
	});
	return {
		block: {
			kind: "list",
			ordered,
			items: raw.map(({ indent, text }) => listItem(indent, text))
		},
		next: at + taken.length
	};
}
function cells(row) {
	return row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => parseInline(cell.trim()));
}
/** A paragraph runs until a blank line or a line that starts another block. */
function startsBlock(line) {
	return line.trim() === "" || [
		FENCE,
		HEADING,
		ITEM,
		QUOTE,
		RULE,
		ROW
	].some((re) => re.test(line));
}
/** Blocks that span several lines: list, quote, table, paragraph. */
function readRun(lines, at, line) {
	const item = ITEM.exec(line);
	if (item !== null) return readList(lines, at, /\d/.test(group$2(item, 2)));
	if (QUOTE.test(line)) {
		const quoted = takeWhile(lines, at, (l) => QUOTE.test(l)).map((l) => l.replace(QUOTE, "$1"));
		return {
			block: {
				kind: "quote",
				inlines: parseInline(quoted.join(" ").trim())
			},
			next: at + quoted.length
		};
	}
	if (ROW.test(line)) {
		const rows = takeWhile(lines, at, (l) => ROW.test(l));
		return {
			block: {
				kind: "table",
				rows: rows.filter((row) => !DIVIDER.test(row)).map(cells)
			},
			next: at + rows.length
		};
	}
	const rest = takeWhile(lines, at + 1, (l) => !startsBlock(l));
	return {
		block: {
			kind: "paragraph",
			inlines: parseInline([line, ...rest].map((l) => l.trim()).join(" "))
		},
		next: at + 1 + rest.length
	};
}
/** The block that starts at line `at`, which is not blank. */
function readBlock(lines, at, line) {
	const fence = FENCE.exec(line);
	if (fence !== null) return readFence(lines, at, group$2(fence, 1));
	const heading = HEADING.exec(line);
	if (heading !== null) return {
		block: {
			kind: "heading",
			level: group$2(heading, 1).length,
			inlines: parseInline(group$2(heading, 2))
		},
		next: at + 1
	};
	if (RULE.test(line)) return {
		block: { kind: "rule" },
		next: at + 1
	};
	return readRun(lines, at, line);
}
/** The blocks of a Markdown text; none for a blank one. */
function parseMarkdown(text) {
	const lines = text.replace(/\r\n?/g, "\n").split("\n");
	const blocks = [];
	let at = 0;
	while (at < lines.length) {
		const line = lines[at];
		if (line.trim() === "") {
			at++;
			continue;
		}
		const read = readBlock(lines, at, line);
		blocks.push(read.block);
		at = read.next;
	}
	return blocks;
}
// src/host/plugin-ui/runs/compose-read.ts
function bodyNodes(state, act) {
	const r = texts.compose.read;
	const { answer } = state;
	if (answer === null) return [loadingNote(r.loading)];
	if (answer.kind === "error") {
		const retry = keyed$1(button("a-btn secondary sm", act.retry, r.retry), "read-retry");
		const box = el("div", "a-result bad", el("strong", "", r.errorTitle), el("span", "", r.errorHint), el("span", "a-read-detail", answer.cause), el("div", "", retry));
		box.setAttribute("role", "alert");
		return [box];
	}
	const blocks = parseMarkdown(answer.text);
	if (blocks.length > 0) return [markdownNode(blocks)];
	return [el("div", "a-result", el("strong", "", r.emptyTitle), el("span", "", r.emptyHint))];
}
function headNode(state, act) {
	const r = texts.compose.read;
	const back = keyed$1(button("a-btn secondary sm a-read-back", act.close, `‹ ${r.back}`), "read-back");
	const close = keyed$1(button("a-btn secondary sm a-read-close", act.close, r.close), "read-close");
	const titles = el("div", "a-read-titles", el("h3", "a-read-title", state.title), el("span", "a-read-info", state.id));
	const edit = keyed$1(button("a-btn secondary sm", act.edit, r.editor), "read-edit");
	edit.disabled = state.answer?.kind !== "text";
	return el("div", "a-read-head", back, titles, edit, close);
}
/** The pane: head with title and id, then the text in one of four states. */
function readPane(state, act) {
	const r = texts.compose.read;
	const edited = state.editError === null ? [] : [el("div", "a-result bad", el("strong", "", r.editorTitle), el("span", "", state.editError))];
	const pane = el("section", "a-read", headNode(state, act), el("div", "a-read-body", ...edited, ...bodyNodes(state, act)));
	pane.tabIndex = -1;
	pane.dataset.key = "read";
	pane.setAttribute("aria-label", r.region(state.title));
	return pane;
}
/** Asks `runs.read` for `state`'s entry; `done` runs once the answer landed, unless a newer ask went out. */
function fetchRead(state, project, done) {
	state.seq += 1;
	const seq = state.seq;
	state.answer = null;
	const land = (answer) => {
		if (state.seq !== seq) return;
		state.answer = answer;
		done();
	};
	transport.request(runsRequests.runsRead, {
		...project,
		id: state.id
	}).then((answered) => {
		const answer = answered;
		if (answer.kind !== "no-workspace") return land(answer);
		const { cause, next } = workspaceMessage(answer.problem);
		land({
			kind: "error",
			cause: `${cause} ${next}`
		});
	}, (_error) => land({
		kind: "error",
		cause: texts.runs.requestFailed
	}));
}
/** Opens the entry in the host's editor (`item.open`); a refusal lands in `editError`. */
function editRead(state, project, done) {
	if (state.answer?.kind !== "text") return;
	state.editError = null;
	const land = (reason) => {
		state.editError = reason;
		done();
	};
	transport.request(requests.itemOpen, {
		...project,
		id: state.id
	}).then((answered) => {
		const answer = answered;
		if (answer.kind === "opened") return land(null);
		if (answer.kind === "error") return land(answer.cause);
		const { cause, next } = workspaceMessage(answer.problem);
		land(`${cause} ${next}`);
	}, (_error) => land(texts.runs.requestFailed));
}
// src/host/plugin-ui/runs/compose-page.ts
/** A start creates a worktree, the run's tasks and the coordinator: more than the host's 30 s. */
const START_TIMEOUT_MS$1 = 12e4;
/** Typing in a field checks once it rests, not once per key. */
const CHECK_DELAY_MS = 250;
const worded$1 = (problem) => {
	const { cause, next } = workspaceMessage(problem);
	return `${cause} ${next}`;
};
/** What the page shows now; null while there is no offer. */
function viewsOf(d) {
	if (d.offer?.kind !== "offer") return null;
	const { compose, dropped, steps, fix, checks, preview, query } = d;
	const { items, agents } = d.offer;
	return {
		compose: composeView({
			items,
			dropped,
			compose,
			steps,
			fix,
			offers: agents.kind === "agents" ? agents.agents : [],
			checks,
			query
		}, texts),
		starts: startPreview({
			items,
			compose,
			steps,
			answer: preview
		}, texts)
	};
}
const canStart = ({ compose, starts }) => compose.canStart && starts.kind === "runs";
/** Sends one request; a missing workspace and a failed request both answer as an error. */
async function ask$1(method, input) {
	try {
		const answer = await transport.request(method, input);
		if (answer.kind !== "no-workspace") return answer;
		const { problem } = answer;
		return {
			kind: "error",
			cause: worded$1(problem)
		};
	} catch {
		return {
			kind: "error",
			cause: texts.runs.requestFailed
		};
	}
}
/** The started run's id, or why none started: the refusal word for word. */
async function askStart(project, request) {
	const failed = (message) => ({
		kind: "failed",
		message
	});
	try {
		const answer = await withSkillConsent(async (skillConfirmation) => await transport.request(runsRequests.runsStart, {
			...project,
			...request,
			...skillConfirmation === void 0 ? {} : { skillConfirmation }
		}, { timeoutMs: START_TIMEOUT_MS$1 }));
		switch (answer.kind) {
			case "cancelled": return answer;
			case "started": return answer;
			case "refused": return failed(answer.cause);
			case "runner-failed": return failed(answer.code === null ? answer.cause : texts.compose.runnerAnswered(answer.code, answer.cause));
			case "no-workspace": return failed(worded$1(answer.problem));
		}
	} catch {
		return failed(texts.runs.requestFailed);
	}
}
const SCROLLERS = ".a-offer-col,.a-read-body";
const isBeside = (node, root) => node === null || node === document.body || root.contains(node);
/** Mounts the page into `root`, hidden until it opens. */
function mountComposition(root, host) {
	let open = null;
	root.hidden = true;
	root.tabIndex = -1;
	root.addEventListener("keydown", (event) => {
		if (open === null) return;
		if (event.key === "Escape" && open.reading !== null) closeRead(open);
		else if (event.key === "Escape") leave();
		else if (event.key === "/") toSearch(event);
	});
	function openPage(chosen) {
		if (open !== null && open.result === "busy") return;
		const draft = host.memory.draft();
		openWith(draft?.query ?? "", ({ items, pipelines }) => {
			const last = host.memory.last();
			if (chosen !== void 0 && draft !== null) return joinChosen(chosen, draft.run, last, items, pipelines);
			if (chosen !== void 0) return {
				compose: prefillChosen(chosen, last, items, pipelines),
				dropped: []
			};
			return draft === null ? prefill(last, items, pipelines) : resume(draft.run, items, pipelines);
		});
	}
	function openWith(query, fill) {
		if (open !== null) end(open);
		const mine = {
			offer: null,
			...prefill(null, [], []),
			query,
			paramsOpen: false,
			preOpen: false,
			droppedOpen: false,
			result: null,
			drag: null,
			steps: null,
			fix: null,
			checks: null,
			preview: null,
			checkSeq: 0,
			checkTimer: null,
			reading: null,
			focusNext: "title",
			listeners: new AbortController()
		};
		open = mine;
		followPointer(mine);
		root.hidden = false;
		host.opened();
		draw();
		readOffer(mine, fill);
	}
	function readOffer(d, fill) {
		d.offer = null;
		ask$1(runsRequests.runsOffer, host.project).then((offer) => {
			if (open !== d) return;
			d.offer = offer;
			if (offer.kind === "offer") {
				Object.assign(d, fill(offer));
				recheck(d);
				if (isBeside(document.activeElement, root)) d.focusNext = "search";
			} else retryOffer = () => readOffer(d, fill);
			draw();
		});
	}
	let retryOffer = () => {};
	function refresh() {
		const d = open;
		if (d?.offer?.kind !== "offer" || d.result === "busy") return;
		ask$1(runsRequests.runsOffer, host.project).then((offer) => {
			if (open !== d || offer.kind !== "offer" || d.result === "busy") return;
			const before = JSON.stringify([d.offer, d.compose]);
			const { compose, dropped } = resume(d.compose, offer.items, offer.pipelines);
			if (compose.pipeline !== d.compose.pipeline) {
				d.steps = null;
				d.fix = null;
			}
			d.offer = offer;
			d.compose = compose;
			d.dropped = [.../* @__PURE__ */ new Set([...d.dropped, ...dropped])];
			if (dropped.length > 0) recheck(d);
			else askChecks(d);
			if (JSON.stringify([offer, compose]) !== before) draw();
		});
	}
	/** Drops the last answers and asks for the current selection. */
	function recheck(d) {
		d.checks = null;
		d.preview = null;
		askChecks(d);
	}
	/** Asks for the start conditions and the runs of the current selection, after a short rest. */
	function askChecks(d) {
		d.checkSeq += 1;
		const seq = d.checkSeq;
		if (d.checkTimer !== null) clearTimeout(d.checkTimer);
		d.checkTimer = setTimeout(() => {
			d.checkTimer = null;
			const runs = previewRequest(d.compose);
			Promise.all([ask$1(runsRequests.runsCheck, {
				...host.project,
				items: takenIds(d.compose),
				pipeline: d.compose.pipeline
			}), runs === null ? null : ask$1(runsRequests.runsPreview, {
				...host.project,
				...runs
			})]).then(([checks, preview]) => {
				if (d.checkSeq !== seq) return;
				const before = JSON.stringify([d.checks, d.preview]);
				d.checks = checks;
				d.preview = preview;
				const usable = checks.kind === "checks" && checks.pipeline.kind === "ok" ? checks.pipeline : null;
				d.steps = usable?.steps ?? null;
				d.fix = usable?.fix ?? null;
				if (open === d && JSON.stringify([checks, preview]) !== before) draw();
			});
		}, CHECK_DELAY_MS);
	}
	/** Shows the text of entry `id` in the read view; the offer, its search and the selection stay as they are. */
	function openRead(d, id, title) {
		const reading = {
			id,
			title,
			answer: null,
			seq: 0,
			editError: null
		};
		d.reading = reading;
		d.focusNext = "read";
		const shown = root.querySelector(".a-read-body");
		if (shown !== null) shown.scrollTop = 0;
		fetchRead(reading, host.project, () => redrawRead(d, reading));
		draw();
	}
	function redrawRead(d, reading) {
		if (open === d && d.reading === reading) draw();
	}
	/** Leaves the read view; the focus goes back to the entry's "Read". */
	function closeRead(d) {
		if (d.reading === null) return;
		d.focusNext = `read:${d.reading.id}`;
		d.reading = null;
		draw();
	}
	/** The pane of the read view for `reading`; its answers redraw only while it is still the one shown. */
	function readNode(d, reading) {
		const redraw = () => redrawRead(d, reading);
		return readPane(reading, {
			close: () => closeRead(d),
			retry: () => {
				d.focusNext = "read";
				fetchRead(reading, host.project, redraw);
				draw();
			},
			edit: () => editRead(reading, host.project, redraw)
		});
	}
	/** Takes the page away; what the memory holds stays. */
	function end(d) {
		if (d.checkTimer !== null) clearTimeout(d.checkTimer);
		d.listeners.abort();
		open = null;
		root.hidden = true;
		root.replaceChildren();
	}
	function leave() {
		if (open === null || open.result === "busy") return;
		const draft = host.memory.draft();
		if (draft !== null) host.memory.keepDraft({
			...draft,
			shown: false
		});
		end(open);
		host.left();
	}
	function discard() {
		if (open === null || open.result === "busy") return;
		host.memory.keepDraft(null);
		end(open);
		host.left();
	}
	async function start(d) {
		const request = viewsOf(d)?.compose.request ?? null;
		if (request === null) return;
		d.result = "busy";
		host.memory.keepDraft(null);
		draw();
		const answer = await askStart(host.project, request);
		if (answer.kind === "started") {
			const { items, pipeline, only, max } = request;
			host.memory.keep({
				items,
				pipeline,
				only,
				max
			});
			host.memory.keepDraft(null);
			if (open === d) end(d);
			host.started(answer.runId);
			return;
		}
		if (answer.kind === "cancelled") d.result = null;
		else {
			d.result = {
				title: texts.compose.errorTitle,
				message: answer.message
			};
			recheck(d);
		}
		keepDraft(d);
		if (open === d) draw();
	}
	function change(d, compose) {
		const decides = (run) => JSON.stringify([takenIds(run), previewRequest(run)]);
		const checked = decides(d.compose) !== decides(compose);
		d.compose = compose;
		if (checked) recheck(d);
		draw();
	}
	function pickPipeline(d, pipeline) {
		d.compose = {
			...d.compose,
			pipeline,
			off: {},
			setups: {}
		};
		d.steps = null;
		d.fix = null;
		recheck(d);
		draw();
	}
	/** Why there is no offer: `runs.offer` has not answered yet, or it answered without one. */
	function offerNote(cause) {
		const c = texts.compose;
		if (cause === null) return loadingNote(c.loading);
		const again = keyed$1(button("a-btn secondary sm", () => {
			retryOffer();
			draw();
		}, texts.runs.readAgain), "offer-again");
		const box = el("div", "a-result bad", el("strong", "", c.offerErrorTitle), el("span", "", cause), el("div", "", again));
		box.setAttribute("role", "alert");
		return box;
	}
	/** Everything below the head while there is an offer. */
	function body(d, offer, views) {
		const offerNode = offerCol(views.compose, {
			query: d.query,
			reading: d.reading?.id ?? null
		}, {
			choose: (ids) => change(d, toggleOffer(d.compose, ids)),
			search: (query) => {
				d.query = query;
				draw();
			},
			read: (id, title) => openRead(d, id, title)
		});
		const starts = el("div", "a-starts");
		const foot = footOf(d);
		const act = {
			change: (compose) => change(d, compose),
			pickPipeline: (pipeline) => pickPipeline(d, pipeline),
			draw,
			typed: (max) => {
				d.compose = {
					...d.compose,
					max
				};
				keepDraft(d);
				recheck(d);
				showStarts();
			}
		};
		const showStarts = () => {
			const now = viewsOf(d);
			if (now === null) return;
			foot.show(now);
			if (d.checks === null) starts.style.minHeight = `${starts.offsetHeight}px`;
			starts.replaceChildren(...previewCard(now.starts, now.compose.pre, d, {
				draw,
				checkAgain: () => {
					recheck(d);
					draw();
				}
			}));
		};
		showStarts();
		return [
			el("div", d.reading === null ? "a-compose-cols" : "a-compose-cols a-reading", offerNode, d.reading === null ? picksCard(views.compose, d, act) : readNode(d, d.reading)),
			pipelineCard(views.compose, offer.pipelines, d, act),
			paramsCard(views.compose, d, act),
			starts,
			...failureNote(d),
			foot.node
		];
	}
	function failureNote(d) {
		if (d.result === null || d.result === "busy") return [];
		const box = el("div", "a-result bad", el("strong", "", d.result.title), el("span", "a-error-text", d.result.message));
		box.setAttribute("role", "alert");
		return [box];
	}
	/** The foot with "Start run"; `show` updates it without a rebuild. */
	function footOf(d) {
		const c = texts.compose;
		const busy = d.result === "busy";
		const status = el("span", "a-foot-text");
		status.setAttribute("role", "status");
		const startButton = keyed$1(button("a-btn", () => void start(d)), "start");
		const cancel = keyed$1(button("a-btn ghost", discard, c.cancel), "cancel");
		cancel.disabled = busy;
		return {
			node: el("div", "a-compose-foot", status, cancel, startButton),
			show(views) {
				const { foot, footBad } = views.compose;
				status.textContent = foot;
				status.className = footBad ? "a-foot-text bad" : "a-foot-text";
				startButton.disabled = busy || !canStart(views);
				const many = views.starts.kind === "runs" && views.starts.runs.length > 1;
				startButton.replaceChildren(...busy ? [el("span", "a-spin"), c.starting] : [many ? c.startMany : c.start]);
			}
		};
	}
	function sheet(d) {
		const back = keyed$1(button("a-btn secondary sm", leave, `‹ ${texts.runs.allRuns}`), "back");
		back.disabled = d.result === "busy";
		const title = keyed$1(el("h2", "a-title", texts.compose.title), "title");
		title.tabIndex = -1;
		const views = viewsOf(d);
		const main = d.offer?.kind === "offer" && views !== null ? body(d, d.offer, views) : [offerNote(d.offer?.kind === "error" ? d.offer.cause : null)];
		return el("div", "a-sheet a-compose-sheet", el("div", "a-compose-head", back, title), ...main);
	}
	/** Rebuilds the page. Focus and scroll positions go over to the new nodes, by `data-key` and by place. */
	function draw() {
		const d = open;
		if (d === null) return;
		keepDraft(d);
		const active = document.activeElement;
		const had = active !== null && root.contains(active);
		const key = active instanceof HTMLElement ? active.dataset.key : void 0;
		const caret = active instanceof HTMLInputElement && ["text", "search"].includes(active.type) ? [active.selectionStart, active.selectionEnd] : null;
		const top = root.scrollTop;
		const scrolls = [...root.querySelectorAll(SCROLLERS)].map((node) => node.scrollTop);
		const startsHeight = root.querySelector(".a-starts")?.offsetHeight ?? 0;
		root.replaceChildren(sheet(d));
		const starts = root.querySelector(".a-starts");
		if (starts !== null && d.checks === null) starts.style.minHeight = `${startsHeight}px`;
		root.querySelectorAll(SCROLLERS).forEach((node, index) => {
			const scrolled = scrolls[index];
			if (scrolled !== void 0) node.scrollTop = scrolled;
		});
		root.scrollTop = top;
		const asked = d.focusNext;
		d.focusNext = null;
		if (asked !== null && nodeOf(asked) !== null) nodeOf(asked)?.focus();
		else if (had) keepFocus(key, caret);
	}
	/** Focuses the new node of the key that had the focus, else the page, so its keys still work. */
	function keepFocus(key, caret) {
		const target = key === void 0 ? null : nodeOf(key);
		(target ?? root).focus({ preventScroll: true });
		if (document.activeElement !== target) root.focus({ preventScroll: true });
		if (caret !== null && target instanceof HTMLInputElement) target.setSelectionRange(caret[0], caret[1]);
	}
	const nodeOf = (key) => root.querySelector(`[data-key="${CSS.escape(key)}"]`);
	/**
	* Hands the run to the memory. Until `runs.offer` answers, the page holds no run of the user's
	* yet, and the draft it opened from stays kept. While a start waits, nothing is kept; a refused
	* start keeps the run again.
	*/
	function keepDraft(d) {
		if (d.offer?.kind !== "offer" || d.result === "busy") return;
		host.memory.keepDraft({
			run: d.compose,
			query: d.query,
			shown: true
		});
	}
	/** "/" goes to the search, unless a field takes the key; a checkbox takes none. */
	function toSearch(event) {
		const t = event.target;
		const typing = t instanceof HTMLInputElement && t.type !== "checkbox" || t instanceof HTMLSelectElement;
		const search = nodeOf("search");
		if (typing || search === null) return;
		event.preventDefault();
		search.focus();
	}
	/** The row under the pointer gives its place to the dragged one until the pointer lets go. */
	function followPointer(d) {
		const { signal } = d.listeners;
		document.addEventListener("pointermove", (event) => dragOver(d, event), { signal });
		const drop = () => {
			if (d.drag === null) return;
			d.drag = null;
			draw();
		};
		document.addEventListener("pointerup", drop, { signal });
		document.addEventListener("pointercancel", drop, { signal });
	}
	function dragOver(d, event) {
		if (d.drag === null) return;
		const over = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-pick]")?.dataset.pick;
		if (over === void 0 || over === d.drag) return;
		const from = d.compose.ids.indexOf(d.drag);
		const to = d.compose.ids.indexOf(over);
		if (from < 0 || to < 0) return;
		change(d, {
			...d.compose,
			ids: move(d.compose.ids, from, to)
		});
	}
	return {
		open: openPage,
		leave,
		refresh,
		close() {
			if (open !== null) end(open);
		}
	};
}
// src/host/plugin-ui/runs/detail.ts
/** The state as a sign drawn from `currentColor`; `label` is its text for screen readers and hover. */
function sign(tone, label) {
	const node = el("span", `a-sign t-${tone}`);
	node.setAttribute("role", "img");
	node.setAttribute("aria-label", label);
	node.title = label;
	return node;
}
function runSign(row) {
	if (row.kind === "ready") return sign(row.tone, row.state);
	const node = el("span", "a-spin");
	node.setAttribute("role", "img");
	node.setAttribute("aria-label", row.state);
	return node;
}
/** A state as text beside its sign; the accent and danger tones stand out. */
function mark$1(tone, text) {
	return el("span", loud(tone) ? `a-mark ${tone}` : "a-mark", text);
}
/** A card with a group head: name, count and a hint below. */
function card(name, count, hint, ...rows) {
	return el("section", "a-card", el("div", "a-card-head", el("span", "a-eyebrow", name), el("span", "a-num", String(count)), el("span", "a-card-hint", hint)), ...rows);
}
/** A button of an action: locked with a spinner while the request of `key` is out. */
function actButton(className, key, act, press, label, busyLabel = label) {
	const busy = act.busy(key);
	const node = button(className, press, ...busy ? [el("span", "a-spin"), busyLabel] : [label]);
	node.dataset.key = key;
	node.disabled = busy;
	if (busy) node.setAttribute("aria-busy", "true");
	return node;
}
/** One fact as a row: label, value and its hint as side info, so touch and keyboard read it too. */
function factNode(fact) {
	return el("span", "a-fact", el("span", "a-fact-label", fact.label), el("span", "a-fact-value", fact.value), el("span", "a-fact-hint", fact.hint));
}
/** "Show terminal" of the coordinator, where the user steers the run, and "Merge" once it may. */
function actions$1(detail, act) {
	const t = texts.runs;
	const buttons = [];
	const { coordinator } = detail;
	if (coordinator !== null) {
		const show = actButton("a-btn secondary", "terminal", act, () => act.showTerminal(coordinator), t.showTerminal);
		show.title = t.terminalHint;
		buttons.push(show);
	}
	if (detail.merge === "offered") {
		const merge = actButton("a-btn", `merge:${detail.runId}`, act, () => act.merge(detail.runId), t.merge, t.merging);
		merge.title = t.mergeHint;
		buttons.push(merge);
	}
	return buttons.length === 0 ? null : el("div", "a-acts", el("div", "a-acts-row", ...buttons));
}
/** One task: place, sign, `<id> · <step>`, the item's title on hover or focus, and its state unless done. */
function taskRow(task) {
	const node = el("div", "a-line", el("span", "a-pos", String(task.pos)), sign(task.tone, task.state), el("span", "a-line-title", task.label), ...task.title === null ? [] : [el("span", "a-quiet", task.title)], el("span", "a-line-grow"), ...deviates(task.tone) ? [mark$1(task.tone, task.state)] : []);
	node.tabIndex = 0;
	return node;
}
/** Why the runner's state is missing, and the tasks of the run. */
function tasks(detail) {
	const t = texts.runs;
	const rows = detail.tasks.length === 0 ? [el("div", "a-empty-row", t.noTasks)] : detail.tasks.map(taskRow);
	return [...detail.notice === null ? [] : [el("div", "a-notice", detail.notice)], card(t.tasksTitle, detail.tasks.length, t.tasksOrder, el("div", "a-rows", ...rows))];
}
function workerPoints(answer) {
	const t = texts.runs;
	if (answer === null) return el("div", "a-card a-wait", loadingNote(t.loadingPoints));
	if (answer.kind === "error") return noteNode({
		failed: true,
		title: t.pointsError,
		message: answer.cause
	});
	const rows = answer.points.map((point) => el("div", "a-point", el("strong", "", t[point.kind]), el("div", "a-meta", `${point.item} · ${point.step}`), el("div", "", point.text), el("div", "", t.pointReason(point.reason))));
	return card(t.pointsTitle, rows.length, t.pointsHint, rows.length === 0 ? el("div", "a-empty-row", t.noPoints) : el("div", "a-card-body", ...rows));
}
function runActions(answer) {
	const t = texts.runs;
	const body = answer === null ? loadingNote(t.loadingActions) : answer.kind === "error" ? noteNode({
		failed: true,
		title: t.actionsError,
		message: answer.cause
	}) : answer.actions.length === 0 ? el("div", "a-empty-row", t.noActions) : el("div", "a-card-body", ...answer.actions.map((entry) => {
		const row = hookActionRow(entry, texts);
		return el("div", "a-point", el("strong", "", row.status), el("div", "a-meta", row.event), el("div", "", row.action), ...row.outcome.map((text) => el("div", "", text)));
	}));
	return el("section", "a-card", el("div", "a-card-head", el("span", "a-eyebrow", t.actionsTitle)), body);
}
function noteNode(note) {
	const node = el("div", note.failed ? "a-fail" : "a-done", el("strong", "", note.title), ...note.message === "" ? [] : [el("span", "", note.message)]);
	node.setAttribute("role", note.failed ? "alert" : "status");
	return node;
}
/** The way out of the run: "All runs" where it took the list's place, "×" beside the list. */
function wayOut(close) {
	const t = texts.runs;
	const back = keyed$1(button("a-btn secondary sm a-run-back", close, `‹ ${t.allRuns}`), "run-back");
	const shut = keyed$1(button("a-x a-run-close", close, "×"), "run-close");
	shut.title = t.closeRun;
	shut.setAttribute("aria-label", t.closeRun);
	return el("div", "a-run-out", back, el("span", "a-meta a-run-kind", t.runLabel), shut);
}
/** The key of the run's heading, which takes the focus when the run opens. */
const RUN_TITLE_KEY = "run-title";
/** One run: the way out, its head with state, start and actions, notices, tasks, points, hook actions and facts. `note` is the outcome of the last action. */
function runPane(row, act, note, points, hookActions) {
	const controls = row.kind === "ready" ? actions$1(row.detail, act) : null;
	const title = keyed$1(el("h2", "a-title", runSign(row), el("span", "", row.title), ...row.kind === "ready" ? [mark$1(row.tone, row.state)] : []), RUN_TITLE_KEY);
	title.tabIndex = -1;
	const head = el("div", "a-run-head", el("div", "a-run-titles", title, el("span", "a-meta", texts.runs.started(row.start))), ...controls === null ? [] : [controls]);
	const pane = el("aside", "a-run-pane", wayOut(act.close), head, ...row.kind === "loading" ? [el("div", "a-card a-wait", loadingNote(texts.runs.loadingTasks))] : [
		...row.detail.merge === "close-terminal" ? [el("div", "a-notice", texts.runs.closeToMerge)] : [],
		...note === null ? [] : [noteNode(note)],
		...tasks(row.detail),
		workerPoints(points),
		runActions(hookActions),
		el("div", "a-facts", ...row.detail.facts.map(factNode))
	]);
	pane.setAttribute("aria-label", texts.runs.runLabel);
	return pane;
}
// src/host/plugin-ui/runs/list.ts
/** The key of a run's card, by which a redraw and the way back from the run find it. */
const cardKey = (runId) => `run:${runId}`;
function runList(rows, chosen, pick) {
	const t = texts.runs;
	const { running, finished, reading } = runGroups(rows);
	const cards = (group) => group.map((row) => runCard(row, row.runId === chosen, () => pick(row.runId)));
	return [group$1(t.runningTitle, cards(running), reading ? loadingNote(t.loadingStatus) : t.noneRunning), group$1(t.finishedTitle, cards(finished), t.noneFinished)];
}
function group$1(name, cards, empty) {
	return el("section", "a-run-group", el("h2", "a-run-group-head", el("span", "a-eyebrow", name), el("span", "a-num", String(cards.length))), ...cards.length === 0 ? [el("div", "a-empty-hint", empty)] : cards);
}
function runCard(row, chosen, pick) {
	const sign = runSign(row);
	sign.setAttribute("aria-hidden", "true");
	const progress = row.kind === "ready" ? row.progress : null;
	const node = button("a-run-card", pick, sign, el("span", "a-run-card-text", el("span", "a-run-card-top", el("span", "a-run-card-title", row.title), el("span", "a-run-card-state", mark$1(row.kind === "ready" ? row.tone : "neutral", row.state), el("span", "a-side", row.start))), ...progress === null ? [] : progressNodes(progress)));
	node.dataset.key = cardKey(row.runId);
	node.title = row.tooltip;
	if (chosen) node.setAttribute("aria-current", "true");
	return node;
}
function progressNodes(progress) {
	const t = texts.runs;
	const total = progress.tasks.length;
	if (total === 0) return [el("span", "a-meta", t.noTasks)];
	const done = t.tasksDone(progress.done, total);
	return [el("span", "a-meta", progress.current === null ? done : `${progress.current} · ${done}`), progressBar(progress.tasks)];
}
/** One bar per task in the color of its state; the text beside it says the same. */
function progressBar(tasks) {
	const bar = el("span", "a-progress", ...tasks.map((tone) => el("span", `t-${tone}`)));
	bar.setAttribute("aria-hidden", "true");
	return bar;
}
// src/host/plugin-ui/runs/page.ts
/** How often the page asks for the state of a run that may still change. */
const POLL_MS = 5e3;
/** Mounts the Runs page into `root`. */
function mountRuns(root, host) {
	/** null until the worker answered the first time. */
	let view = null;
	/** The open run; null while the list stands alone. */
	let selected = host.run;
	/** A run to select once a request made after its start lists it. */
	let startedRun = null;
	/** The outcome of the last action; a new action or another run clears it. */
	let note = null;
	/** The keys of the buttons whose request is out (`once`); their buttons stay locked. */
	const pending = /* @__PURE__ */ new Set();
	const count = el("span", "a-num");
	const composeButton = keyed$1(button("a-btn", () => composition.open(), texts.compose.open), "compose");
	const head = el("div", "a-head", el("span", "a-name", texts.runs.title), count, el("span", "a-head-end", composeButton));
	const page = el("div", "a-page a-runs-page");
	page.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || drawn === null || drawn.run === null) return;
		event.preventDefault();
		closeRun();
	});
	const composePage = el("section", "a-page a-compose-page");
	composePage.setAttribute("aria-label", texts.compose.title);
	const composition = mountComposition(composePage, {
		project: host.project,
		memory: host.compose,
		opened: () => {
			page.hidden = true;
		},
		left: () => {
			page.hidden = false;
			focusCompose();
		},
		started: (runId) => {
			page.hidden = false;
			started(runId);
		}
	});
	root.replaceChildren(page, composePage);
	async function load() {
		let answer;
		try {
			answer = await transport.request(runsRequests.runsList, host.project);
		} catch {
			return {
				kind: "error",
				cause: texts.runs.requestFailed
			};
		}
		if (answer.kind === "no-workspace") {
			const { cause, next } = workspaceMessage(answer.problem);
			return {
				kind: "error",
				cause: `${cause} ${next}`
			};
		}
		return answer;
	}
	let closed = false;
	let loading = false;
	let listWanted = false;
	let countWanted = false;
	let retryList = false;
	let listed = null;
	/**
	* The runs whose status may still change, so the page reads them again: those without an answer
	* yet, those the host could not read, and those whose coordinator is not known closed.
	*/
	function unsettled(current) {
		return current.answer.runs.filter(({ runId }) => {
			const status = current.statuses.get(runId);
			if (status === void 0 || status.kind === "unreadable") return true;
			return status.kind === "known" && !status.coordinatorClosed;
		});
	}
	/** The statuses of the last list that still belong to the same runs in `answer`. */
	function keptStatuses(answer) {
		const statuses = /* @__PURE__ */ new Map();
		for (const run of answer.runs) {
			const previous = listed?.answer.runs.find((entry) => entry.runId === run.runId);
			const status = listed?.statuses.get(run.runId);
			if (previous?.coordinator === run.coordinator && status !== void 0) statuses.set(run.runId, status);
		}
		return statuses;
	}
	/** Opens the run started here once a list asked for after its start names it; a run no longer listed closes. */
	function select(runs, startedBeforeLoad) {
		if (startedBeforeLoad !== null && startedBeforeLoad === startedRun && runs.rows.some((row) => row.runId === startedBeforeLoad)) {
			selected = startedBeforeLoad;
			startedRun = null;
			if (document.activeElement === document.body) focusNext = RUN_TITLE_KEY;
		} else selected = runs.rows.some((row) => row.runId === selected) ? selected : null;
	}
	/** Asks for the list and draws it; `listed` holds it afterwards, null after an error. */
	async function listRuns() {
		loading = true;
		const startedBeforeLoad = startedRun;
		try {
			const answer = await load();
			if (closed) return;
			host.showCount(answer.kind === "runs" ? answer.runs.length : null);
			retryList = answer.kind === "error" && (retryList || listed !== null && unsettled(listed).length > 0);
			const statuses = answer.kind === "runs" ? keptStatuses(answer) : /* @__PURE__ */ new Map();
			listed = answer.kind === "runs" ? {
				answer,
				statuses,
				reading: /* @__PURE__ */ new Set()
			} : null;
			pending.delete("read-again");
			view = pageView(answer, texts, statuses);
			if (view.kind === "runs") {
				const previous = selected;
				select(view, startedBeforeLoad);
				if (previous !== selected) {
					points = null;
					hookActions = null;
					if (selected !== null && statuses.has(selected)) readPoints(selected);
				}
				if (selected !== null && !root.hidden) readActions(selected);
			}
			draw();
		} finally {
			loading = false;
		}
	}
	async function loadStatus(runId) {
		try {
			const answer = await transport.request(runsRequests.runsNow, {
				...host.project,
				runId
			});
			if (answer.kind !== "no-workspace") return answer;
			const { cause, next } = workspaceMessage(answer.problem);
			return {
				kind: "unreadable",
				cause: `${cause} ${next}`
			};
		} catch {
			return {
				kind: "unreadable",
				cause: texts.runs.requestFailed
			};
		}
	}
	let points = null;
	let pointsRequest = 0;
	async function loadPoints(runId) {
		try {
			const answer = await transport.request(runsRequests.runsPoints, {
				...host.project,
				runId
			});
			if (answer.kind !== "no-workspace") return answer;
			const { cause, next } = workspaceMessage(answer.problem);
			return {
				kind: "error",
				cause: `${cause} ${next}`
			};
		} catch (error) {
			return {
				kind: "error",
				cause: error instanceof Error ? error.message : String(error)
			};
		}
	}
	function readPoints(runId) {
		const request = ++pointsRequest;
		loadPoints(runId).then((answer) => {
			if (closed || selected !== runId || request !== pointsRequest) return;
			points = answer;
			draw();
		});
	}
	let hookActions = null;
	const readingActions = /* @__PURE__ */ new Set();
	async function loadActions(runId) {
		try {
			const answer = await transport.request(runsRequests.runsActions, {
				...host.project,
				runId
			});
			if (answer.kind !== "no-workspace") return answer;
			const { cause, next } = workspaceMessage(answer.problem);
			return {
				kind: "error",
				cause: `${cause} ${next}`
			};
		} catch (error) {
			return {
				kind: "error",
				cause: error instanceof Error ? error.message : String(error)
			};
		}
	}
	function readActions(runId) {
		if (readingActions.has(runId)) return;
		readingActions.add(runId);
		loadActions(runId).then((answer) => {
			readingActions.delete(runId);
			if (closed || selected !== runId) return;
			hookActions = answer;
			draw();
		});
	}
	function readStatuses(current, runs) {
		if (closed || root.hidden || current !== listed) return;
		for (const { runId } of runs) {
			if (current.reading.has(runId)) continue;
			current.reading.add(runId);
			loadStatus(runId).then((status) => {
				if (closed || current !== listed) return;
				current.reading.delete(runId);
				current.statuses.set(runId, status);
				if (selected === runId) readPoints(runId);
				view = pageView(current.answer, texts, current.statuses);
				draw();
			});
		}
	}
	/** A run started here waits to be listed, or a failed list is asked again. */
	function listPending() {
		return startedRun !== null || retryList;
	}
	async function refreshRuns() {
		if (closed) return;
		const refreshCount = countWanted;
		countWanted = false;
		if (root.hidden) {
			if (refreshCount) await listRuns();
			return;
		}
		if (!refreshCount && !listWanted && !listPending()) {
			if (listed !== null) readStatuses(listed, unsettled(listed));
			return;
		}
		const refreshAll = listWanted;
		listWanted = false;
		await listRuns();
		const current = listed;
		if (closed || current === null) return;
		seen().then(() => readStatuses(current, refreshAll ? current.answer.runs : unsettled(current)));
	}
	const refresh = paced(refreshRuns, 0, seen);
	function reload() {
		composition.refresh();
		listWanted = true;
		if (!closed && !root.hidden) refresh.now();
	}
	/** Sends one request of the button `key`, once at a time; what it answers becomes `note`. */
	function perform(key, title, _method, send) {
		if (!pending.has(key)) note = null;
		once(pending, key, draw, async () => {
			try {
				note = await send();
			} catch {
				note = failed(title, texts.runs.requestFailed);
			}
		});
	}
	const failed = (action, message) => ({
		failed: true,
		title: texts.runs.actionFailed(action),
		message
	});
	const act = {
		showTerminal(terminal) {
			const action = texts.runs.showTerminal;
			perform("terminal", action, requests.terminalFocus, async () => {
				const answer = await transport.request(requests.terminalFocus, { terminal });
				reload();
				if (answer.kind === "focused") return null;
				return failed(action, answer.kind === "error" ? answer.cause : texts.runs.terminalNotFocused);
			});
		},
		merge(runId) {
			perform(`merge:${runId}`, texts.runs.merge, runsRequests.runsMerge, async () => {
				const answer = await transport.request(runsRequests.runsMerge, {
					...host.project,
					runId
				});
				reload();
				if (answer.kind !== "no-workspace") return mergeNote(answer, texts);
				const { cause, next } = workspaceMessage(answer.problem);
				return failed(texts.runs.merge, `${cause} ${next}`);
			});
		},
		close: closeRun,
		busy: (key) => pending.has(key)
	};
	/** Chooses the run that just started, which the next load lists. */
	function started(runId) {
		startedRun = runId;
		note = null;
		host.choose(runId);
		reload();
	}
	/** The list is back after "Compose run": its button has the focus again. */
	function focusCompose() {
		for (const key of [
			"compose-empty",
			"compose",
			"read-again"
		]) {
			const node = keyedNode(key);
			if (node === null || node.offsetParent === null) continue;
			node.focus();
			return;
		}
	}
	function pick(runId) {
		startedRun = null;
		if (runId !== selected) {
			forgetDetail();
			focusNext = RUN_TITLE_KEY;
		}
		readPoints(runId);
		selected = runId;
		readActions(runId);
		host.choose(runId);
		draw();
	}
	/** Drops what belongs to the run that was open. */
	function forgetDetail() {
		note = null;
		points = null;
		hookActions = null;
	}
	/** Leaves the open run; the list keeps the focus on its card. */
	function closeRun() {
		if (selected === null) return;
		focusNext = cardKey(selected);
		selected = null;
		forgetDetail();
		host.choose(null);
		draw();
	}
	/** Asks again after a failed list; the button stays busy until the answer is there. */
	function readAgain() {
		pending.add("read-again");
		draw();
		reload();
	}
	/** The node to focus after the next redraw; null keeps the focus where it is. */
	let focusNext = null;
	/** The scrolled nodes of the last redraw and the run they showed. */
	let drawn = null;
	const redraw = redrawOnChange(render);
	function draw() {
		redraw([
			view,
			selected,
			points,
			hookActions,
			note,
			[...pending]
		]);
	}
	function render() {
		const active = document.activeElement;
		const kept = active instanceof HTMLElement && page.contains(active) ? active.dataset.key : void 0;
		const top = page.scrollTop;
		const last = drawn;
		const listTop = last === null ? 0 : last.list.scrollTop;
		const runTop = last === null || last.run === null ? 0 : last.run.scrollTop;
		count.textContent = view === null || view.kind === "error" ? "" : String(view.kind === "runs" ? view.rows.length : 0);
		composeButton.hidden = view === null || view.kind !== "runs";
		const list = el("div", "a-run-list", el("div", "a-sheet", head, ...body()));
		const run = openRun();
		page.className = `a-page a-runs-page${run === null ? "" : " a-run-open"}`;
		page.replaceChildren(list, ...run === null ? [] : [run]);
		drawn = {
			list,
			run,
			runId: run === null ? null : selected
		};
		list.scrollTop = listTop;
		const sameRun = last !== null && last.runId === drawn.runId;
		if (run !== null && sameRun) run.scrollTop = runTop;
		page.scrollTop = run !== null && !sameRun ? 0 : top;
		restoreFocus(kept);
	}
	/** Focuses what an action asked for, else the new node of the key that had the focus. */
	function restoreFocus(kept) {
		const key = focusNext ?? kept;
		const keepsScroll = focusNext === null;
		focusNext = null;
		if (key === void 0) return;
		const target = keyedNode(key);
		(target !== null && target.offsetParent === null ? keyedNode(RUN_TITLE_KEY) : target)?.focus({ preventScroll: keepsScroll });
	}
	const keyedNode = (key) => page.querySelector(`[data-key="${CSS.escape(key)}"]`);
	function openRun() {
		if (view?.kind !== "runs") return null;
		const row = view.rows.find(({ runId }) => runId === selected);
		return row === void 0 ? null : runPane(row, act, note, points, hookActions);
	}
	/** The list column below its head, in each of the page's four states. */
	function body() {
		const t = texts.runs;
		if (view === null) return [el("div", "a-card a-wait", loadingNote(t.loading))];
		switch (view.kind) {
			case "empty": return [el("div", "a-card a-empty", el("span", "a-empty-title", t.emptyTitle), el("span", "a-empty-hint", t.emptyHint), keyed$1(button("a-btn", () => composition.open(), texts.compose.open), "compose-empty"))];
			case "error": return [failedList(view.message)];
			case "runs": return [...view.notice === null ? [] : [el("div", "a-notice", view.notice)], ...runList(view.rows, selected, pick)];
		}
	}
	function failedList(cause) {
		const t = texts.runs;
		const reading = pending.has("read-again");
		const again = keyed$1(button("a-btn secondary", readAgain, ...reading ? [el("span", "a-spin")] : [], t.readAgain), "read-again");
		if (reading) again.setAttribute("aria-busy", "true");
		const message = el("div", "a-error", el("strong", "", t.errorTitle), el("span", "", cause), el("span", "", t.errorNext));
		message.setAttribute("role", "alert");
		return el("div", "a-failed-list", message, again);
	}
	draw();
	if (host.compose.draft()?.shown === true) composition.open();
	const poll = setInterval(() => {
		if (loading || root.hidden || root.offsetParent === null) return;
		if (view?.kind === "runs" && selected !== null) readActions(selected);
		if (listPending() || listed !== null && unsettled(listed).length > 0) refresh.ask();
	}, POLL_MS);
	return {
		close() {
			closed = true;
			composition.close();
			clearInterval(poll);
		},
		enter() {
			if (!loading) reload();
		},
		reload,
		refreshCount() {
			countWanted = true;
			if (!closed) refresh.now();
		},
		compose: (items) => composition.open(items),
		show(runId) {
			composition.leave();
			started(runId);
		}
	};
}
// src/host/plugin-ui/logo.ts
/** The oxolotl logo as a decorative image; its control or text names it. */
function logo(className) {
	const image = element("img", className);
	image.alt = "";
	image.src = "data:image/png;base64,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";
	return image;
}
// src/host/plugin-ui/settings/agent-form.ts
var AgentForm = class {
	data = null;
	changes = {};
	revision = 0;
	readFailed = false;
	saving = false;
	note = "";
	request;
	project;
	texts;
	constructor(request, project, texts) {
		this.request = request;
		this.project = project;
		this.texts = texts;
	}
	get ready() {
		return this.data !== null;
	}
	get dirty() {
		return Object.keys(this.changes).length > 0;
	}
	get settingsPlace() {
		return this.texts.agentPreferences.place(this.data?.settingsFile ?? null);
	}
	value(key) {
		const value = this.changes[key] ?? this.data?.values[key];
		if (value === void 0) throw new Error(`agents.settings: missing ${key}. Reload the settings.`);
		return value;
	}
	rows() {
		if (!this.data) return [];
		const s = this.texts.agentPreferences;
		const agents = this.data.agents.map((value) => ({
			value,
			label: this.texts.agentName(value)
		}));
		return Object.keys(roleKeys).map((role) => {
			const keys = roleKeys[role];
			const agent = this.value(keys.agent);
			const options = [{
				value: "",
				label: role === "companion" ? s.watched : s.defaultAgent
			}, ...agents];
			if (!options.some((option) => option.value === agent)) options.push({
				value: agent,
				label: agent
			});
			return {
				label: s[role],
				keys,
				agent,
				options,
				locked: role === "companion" && !agent,
				model: this.value(keys.model),
				effort: this.value(keys.effort)
			};
		});
	}
	change(key, value) {
		if (this.saving) return;
		if (this.data?.values[key] === value) delete this.changes[key];
		else this.changes[key] = value;
		if (key === roleKeys.companion.agent && !value) {
			delete this.changes[roleKeys.companion.model];
			delete this.changes[roleKeys.companion.effort];
		}
		this.note = "";
	}
	cancel() {
		this.changes = {};
		this.note = "";
	}
	async reload() {
		if (this.saving) return;
		await this.load(projectSettingsRequests.agents, this.project);
	}
	async save() {
		if (this.saving || !this.dirty) return;
		this.saving = true;
		this.note = this.texts.agentPreferences.saving;
		try {
			await this.load(projectSettingsRequests.saveAgents, {
				...this.project,
				changes: this.changes
			});
		} finally {
			this.saving = false;
		}
	}
	async load(name, input) {
		const revision = ++this.revision;
		const s = this.texts.agentPreferences;
		try {
			const result = await this.request(name, input);
			if (this.revision !== revision) return;
			if ("kind" in result) {
				this.readFailed = !this.saving;
				this.note = settingFaultText(result.fault, this.texts);
				return;
			}
			this.data = result;
			if (this.saving) {
				this.changes = {};
				this.note = s.saved;
			} else if (this.readFailed || !this.dirty) this.note = "";
			this.readFailed = false;
		} catch (error) {
			if (this.revision !== revision) return;
			this.readFailed = !this.saving;
			this.note = s.error(error instanceof Error ? error.message : String(error));
		}
	}
};
// src/host/plugin-ui/settings/agents.ts
const s$1 = texts.agentPreferences;
/** The section "Agents". A reload updates its fields in place, so typing keeps focus and caret. */
function agentPanel(panel, project) {
	const form = new AgentForm((name, input) => transport.request(name, input), project, texts);
	const fields = el("div", "");
	const note = el("div", "a-note");
	note.setAttribute("role", "status");
	const save = button("a-btn a-primary", () => void submit(), s$1.save);
	const cancel = button("a-btn", () => void discard(), s$1.cancel);
	const retry = button("a-btn", () => void reload(), s$1.retry);
	let rows = [];
	panel.replaceChildren(fields, note, el("div", "settings-appearance", save, cancel, retry));
	function update() {
		note.textContent = form.note;
		save.disabled = !form.dirty || form.saving;
		cancel.disabled = save.disabled;
		retry.disabled = form.saving;
	}
	function draw() {
		update();
		const entries = form.rows();
		if (rows.length === 0 && entries.length > 0) {
			rows = entries.map((entry) => agentRow(form, entry, draw));
			fields.replaceChildren(el("p", "", s$1.help), el("p", "", form.settingsPlace), ...rows.map((row) => row.view));
		}
		rows.forEach((row, index) => {
			const entry = entries[index];
			if (entry !== void 0) row.sync(entry);
		});
	}
	/** A pressed button that turns disabled drops the focus; the next usable one takes it. */
	function keepFocus() {
		const at = document.activeElement;
		if (at === document.body || at === save || at === cancel) (save.disabled ? retry : save).focus();
	}
	async function submit() {
		const result = form.save();
		draw();
		await result;
		draw();
		keepFocus();
	}
	async function discard() {
		form.cancel();
		draw();
		keepFocus();
		await reload();
	}
	async function reload() {
		if (!form.ready) note.textContent = texts.settings.loading;
		await form.reload();
		draw();
	}
	return { reload };
}
function agentRow(form, { keys, label }, changed) {
	const agent = el("select", "");
	agent.addEventListener("change", () => {
		form.change(keys.agent, agent.value);
		changed();
	});
	const model = textInput(keys.model);
	const effort = textInput(keys.effort);
	const reason = el("div", "a-note", s$1.lock);
	const view = el("fieldset", "settings-agent", el("legend", "", label), el("label", "", s$1.agent, agent), el("label", "", s$1.model, model), el("label", "", s$1.effort, effort), reason);
	let offered = "";
	function textInput(key) {
		const input = el("input", "");
		input.addEventListener("input", () => {
			form.change(key, input.value);
			changed();
		});
		return input;
	}
	function syncAgent({ options, agent: chosen }) {
		const offer = JSON.stringify(options);
		if (offer !== offered) {
			offered = offer;
			agent.replaceChildren(...options.map(({ value, label }) => {
				const option = el("option", "", label);
				option.value = value;
				return option;
			}));
		}
		agent.value = chosen;
	}
	function syncText(input, value, locked) {
		const shown = locked ? "" : value;
		if (input.value !== shown) input.value = shown;
		input.disabled = locked;
		input.placeholder = locked ? "" : s$1.inherited;
	}
	return {
		view,
		sync(entry) {
			view.disabled = form.saving;
			reason.hidden = !entry.locked;
			syncAgent(entry);
			syncText(model, entry.model, entry.locked);
			syncText(effort, entry.effort, entry.locked);
		}
	};
}
// src/host/plugin-ui/settings/skill-removal.ts
const t$1 = texts.skillFiles;
function projectSkillActions(project, changed) {
	const panel = el("div", "settings-skill-files");
	const content = el("div", "");
	const feedback = el("p", "a-hint");
	feedback.setAttribute("role", "status");
	panel.append(content, feedback);
	let revision = 0;
	async function reload() {
		const current = ++revision;
		try {
			const answer = await transport.request(skillRequests.list, project);
			if (current !== revision) return;
			if (answer.kind === "error") throw new Error(answer.cause);
			const installed = answer.paths.length > 0;
			changed(installed);
			const control = button("a-btn sm", () => void remove(control), t$1.remove);
			content.replaceChildren(installed ? el("div", "", el("h3", "", t$1.installedHead), el("ul", "skill-paths", ...answer.paths.map((path) => el("li", "", el("code", "", path)))), control) : el("p", "a-hint", t$1.missingNote));
		} catch (error) {
			if (current === revision) content.replaceChildren(el("p", "a-hint", `${t$1.loadFailed} ${messageOf(error)}`));
		}
	}
	async function remove(control) {
		control.disabled = true;
		feedback.textContent = "";
		try {
			const result = await withSkillConsent(async (skillConfirmation) => await transport.request(skillRequests.remove, {
				...project,
				...skillConfirmation === void 0 ? {} : { skillConfirmation }
			}));
			if (result.kind === "error") feedback.textContent = result.cause;
			if (result.kind === "removed") {
				feedback.textContent = t$1.removed;
				await reload();
			}
		} catch (error) {
			feedback.textContent = messageOf(error);
		} finally {
			control.disabled = false;
			if (control.isConnected) control.focus();
		}
	}
	return {
		panel,
		reload
	};
}
// src/host/plugin-ui/settings/page.ts
const s = texts.settings;
const SETTINGS_CSS = `
.settings-page{--settings-inset:clamp(12px,2.4vw,22px);overflow-wrap:anywhere;padding-block:clamp(20px,4vw,48px)}
.settings-article{width:min(100%,760px);margin-inline:auto}
.settings-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:20px}
.settings-head h1{margin:0;font-size:clamp(1.6rem,3vw,2.4rem)}
.settings-groups{border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card)}
.settings-group+.settings-group,.settings-stage+.settings-stage,.settings-gate+.settings-gate{border-top:1px solid var(--oxo-border)}
.settings-group h2{margin:0;font-size:1.05rem}
.settings-header{display:grid;grid-template-columns:32px auto minmax(0,1fr) 16px;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:64px;padding:10px var(--settings-inset);text-align:left;border:0;border-radius:inherit;background:none;cursor:pointer}
.settings-group:first-child,.settings-group:first-child h2{border-radius:9px 9px 0 0}
.settings-group:last-child,.settings-group:last-child h2{border-radius:0 0 9px 9px}
.settings-header:hover,.settings-header[aria-expanded=true]{background:var(--oxo-secondary)}
.settings-header:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-3px}
.settings-badge{display:grid;place-items:center;width:30px;height:30px;border:1px solid var(--oxo-border);border-radius:6px;background:var(--oxo-muted)}
.settings-icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
.settings-header[aria-expanded=true]>.settings-icon{transform:rotate(90deg)}
.settings-summary{font-size:.92rem;font-weight:400;text-align:right;color:var(--oxo-muted-foreground)}
.settings-agent{min-width:0;margin:12px 0;padding:10px;border:1px solid var(--oxo-border);border-radius:6px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px}
.settings-agent legend{font-weight:600}
.settings-agent label{min-width:0;display:grid;gap:4px}
.settings-agent .a-note{grid-column:1/-1}
.settings-agent [hidden]{display:none}
.settings-agent input,.settings-agent select{min-width:0;width:100%;box-sizing:border-box;min-height:32px;font:inherit;color:inherit;background:var(--oxo-background);border:1px solid var(--oxo-border);border-radius:4px}
.settings-agent :focus-visible{outline:2px solid var(--oxo-ring)}
.settings-appearance{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.settings-appearance select{margin-inline-start:8px;min-height:28px;font:inherit;color:inherit;background:var(--oxo-background);border:1px solid var(--oxo-border);border-radius:4px}
.settings-panel{padding:16px var(--settings-inset)}
.settings-panel[hidden],.settings-article[hidden]{display:none}
.settings-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0;width:100%}
.settings-facts dt,.settings-stage-facts,.settings-gate dt{color:var(--oxo-muted-foreground)}
.settings-facts dd{margin:4px 0 0;font-weight:600}
.settings-facts div+div{border-left:1px solid var(--oxo-border);padding-left:8px}
.settings-stages{list-style:none;padding:0;margin:0}
.settings-stage{display:flex;align-items:center;gap:8px;padding:8px 0}
.settings-stage .a-btn{margin-left:auto}
.settings-stage-facts{font-size:.92rem}
.settings-gate{margin:0;padding:8px 0}
.settings-gate dd{margin:4px 0 0}
.settings-map{width:100%;table-layout:fixed;border-collapse:collapse;text-align:left}
.settings-map th,.settings-map td{padding:5px 8px}
.settings-map td{border-top:1px solid var(--oxo-border)}
.settings-notice{margin:clamp(0px,8vh,64px) auto 0;width:min(100%,440px);display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.settings-notice[hidden]{display:none}
.settings-loading{display:grid;gap:12px;width:100%}
.settings-empty{margin:0}
.settings-pipeline{display:flex;flex-direction:column;gap:10px;min-width:0}
.settings-pipeline[hidden]{display:none}
.settings-pipeline .a-card,.settings-pipeline .a-card-body,.settings-pipeline .a-select{min-width:0}
.settings-pipeline .a-head{justify-content:flex-end}
@media (width < 640px){
  .settings-header{grid-template-columns:32px minmax(0,1fr) 16px;gap:0 10px}
  .settings-badge{grid-row:1/3}
  .settings-summary{grid-column:2;grid-row:2;text-align:left}
  .settings-header>.settings-icon{grid-column:3;grid-row:1/3}
  .settings-stage{flex-wrap:wrap}
}
`;
const labels = {
	agents: texts.agentPreferences.title,
	evolution: texts.evolution.title,
	appearance: texts.appearance.title,
	project: texts.shell.project,
	stages: s.stages,
	gates: s.gates,
	skills: texts.shell.skills,
	pipelines: texts.pipelines.tab
};
const marks = {
	agents: "M4 20v-2a8 6 0 0 1 16 0v2 M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8",
	evolution: "M3 17 10 10l4 4 7-9 M14 5h7v7",
	appearance: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 3v18",
	project: "M3 7h6l2 2h10v10H3z M3 7V5h7l2 2h8v2",
	stages: "M6 7v3m0 4v3 M6 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M6 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M6 17a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M11 5h8m-8 7h6m-6 7h8",
	gates: "M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6z M8 12l3 3 5-6",
	skills: "m8 6-5 6 5 6m8-12 5 6-5 6m-3-15-2 18",
	pipelines: "M3 9h5v6H3z M16 3h5v6h-5z M16 15h5v6h-5z M8 12h4V6h4m-4 6v6h4"
};
function mountSettings(root, project, initial, onSelection) {
	const operator = operatorActions(root, project);
	const notice = el("div", "settings-notice", loading());
	let shown = initial;
	function makeGroup(section) {
		return group(section, () => {
			select(section === shown ? null : section);
			onSelection(shown);
		});
	}
	const panels = {
		project: makeGroup("project"),
		stages: makeGroup("stages"),
		gates: makeGroup("gates"),
		skills: makeGroup("skills"),
		pipelines: makeGroup("pipelines"),
		evolution: makeGroup("evolution"),
		agents: makeGroup("agents")
	};
	const agents = agentPanel(panels.agents.panel, project);
	panels.agents.summary.textContent = texts.agentPreferences.scope;
	const groups = Object.values(panels);
	if (transport.appearance) {
		const appearance = makeGroup("appearance");
		appearance.panel.append(appearanceControls(transport.appearance));
		groups.push(appearance);
	}
	const skills = projectSkillActions(project, (installed) => {
		const count = current === null ? 0 : Object.keys(current.skills).length;
		const t = texts.skillFiles;
		panels.skills.summary.textContent = `${s.skillCount(count)} · ${installed ? t.installed : t.missing}`;
	});
	const pipelineRoot = el("div", "settings-pipeline");
	const noPipelines = el("div", "settings-pipeline", ...noPipelinesNotes(), el("div", "a-head", operator.action("new-pipeline", s.createPipeline)));
	panels.pipelines.panel.append(pipelineRoot, noPipelines);
	const article = el("article", "settings-article", el("header", "settings-head", el("h1", "", s.tab), operator.action("setup", s.setup)), el("div", "settings-groups", ...groups.map((group) => group.view)));
	article.hidden = true;
	root.replaceChildren(el("div", "a-page settings-page", notice, article, operator.feedback));
	let latest = 0;
	let closed = false;
	let current = null;
	let pipelineCount = 0;
	let pipelines = null;
	function select(section) {
		const openedPipelines = shown !== "pipelines" && section === "pipelines";
		shown = section;
		for (const group of groups) {
			const expanded = group.section === shown;
			group.control.setAttribute("aria-expanded", String(expanded));
			group.panel.hidden = !expanded;
		}
		if (section === "agents") agents.reload();
		if (openedPipelines) reloadPipelines();
		if (section === "skills") skills.reload();
	}
	function reloadPipelines() {
		if (article.hidden || shown !== "pipelines" || pipelineCount === 0) return;
		if (pipelines === null) pipelines = mountPipelines(pipelineRoot, project);
		else pipelines.reload();
	}
	function present(settings) {
		const facts = projectFacts(settings);
		if (!settings.initialized) {
			article.hidden = true;
			showNotice(logo("t-state-logo"), el("h1", "t-title", s.empty), el("p", "t-text t-muted", s.uninitialized), projectValues(facts), operator.action("setup", s.setup));
			return;
		}
		notice.hidden = true;
		article.hidden = false;
		if (JSON.stringify(current) !== JSON.stringify(settings)) {
			pipelineCount = settings.gates.filter((gate) => gate.kind === "merge").length;
			pipelineRoot.hidden = pipelineCount === 0;
			noPipelines.hidden = pipelineCount !== 0;
			const summary = summaries(settings, facts, pipelineCount);
			for (const group of groups) if (group.section !== "agents" && group.section !== "appearance" && group.section !== "evolution") group.summary.textContent = summary[group.section];
			panels.project.panel.replaceChildren(projectValues(facts));
			panels.stages.panel.replaceChildren(stageDetails(settings.stages, operator.action));
			panels.gates.panel.replaceChildren(gateDetails(settings.gates));
			panels.skills.panel.replaceChildren(skillDetails(settings.skills), skills.panel);
			current = settings;
		}
		if (shown === "agents") agents.reload();
		if (shown === "skills") skills.reload();
		reloadPipelines();
	}
	function showNotice(...children) {
		notice.replaceChildren(...children);
		notice.hidden = false;
	}
	function fail(cause, next) {
		article.hidden = true;
		showNotice(failure(cause, next), button("t-button t-button-main", () => void reload(), s.retry));
	}
	async function reload() {
		const revision = ++latest;
		if (current === null || article.hidden) showNotice(loading());
		let answer;
		try {
			answer = await transport.request(projectSettingsRequests.read, project);
		} catch (error) {
			answer = {
				kind: "error",
				cause: messageOf(error)
			};
		}
		if (closed || revision !== latest) return;
		switch (answer.kind) {
			case "settings": {
				present(answer.settings);
				if (!answer.settings.initialized) return;
				panels.evolution.summary.textContent = texts.evolution.loading;
				const state = await readEvolution(project);
				if (closed || revision !== latest) return;
				panels.evolution.summary.textContent = typeof state === "string" ? state : evolutionSummary(state);
				panels.evolution.panel.textContent = typeof state === "string" ? state : texts.evolution.level[state.autonomy];
				break;
			}
			case "error":
				fail(answer.cause, s.errorNext);
				break;
			case "no-workspace": {
				const { cause, next } = workspaceMessage(answer.problem);
				fail(cause, next);
				break;
			}
		}
	}
	select(initial);
	return {
		select,
		reload,
		close: () => {
			closed = true;
		}
	};
}
function group(section, toggle) {
	const summary = el("span", "settings-summary");
	const panel = el("div", "settings-panel");
	panel.id = `settings-panel-${section}`;
	const control = button("settings-header", toggle, el("span", "settings-badge", mark(marks[section])), el("strong", "", labels[section]), summary, mark("m9 5 7 7-7 7"));
	control.setAttribute("aria-controls", panel.id);
	return {
		section,
		control,
		summary,
		panel,
		view: el("section", "settings-group", el("h2", "", control), panel)
	};
}
function mark(path) {
	return svg("svg", {
		class: "settings-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true"
	}, svg("path", { d: path }));
}
function projectFacts({ backend, size, risk }) {
	return [
		[s.backend, backend === "local" ? s.localBackend : backend],
		[s.size, size ?? s.unset],
		[s.risk, risk === null ? s.unset : s.risks[risk]]
	];
}
function summaries(settings, facts, pipelineCount) {
	const reached = settings.stages.filter((stage) => stage.reached).length;
	const verify = settings.gates.filter((gate) => gate.kind === "verify").length;
	const modes = new Set(settings.gates.flatMap((gate) => gate.kind === "merge" ? [s.mergeModes[gate.mode]] : []));
	return {
		project: facts.map(([, value]) => value).join(" · "),
		stages: s.stageProgress(reached, settings.stages.length),
		gates: s.gateSummary(s.verifyCount(verify), [...modes].join(" / ") || s.unset),
		skills: s.skillCount(Object.keys(settings.skills).length),
		pipelines: s.pipelineCount(pipelineCount)
	};
}
function projectValues(facts) {
	return el("dl", "settings-facts", ...facts.map(([label, value]) => el("div", "", el("dt", "", label), el("dd", "", value))));
}
function stageDetails(stages, action) {
	if (stages.length === 0) return el("p", "a-note settings-empty", s.noStages);
	return el("ol", "settings-stages", ...stages.map((stage) => stageRow(stage, action)));
}
function stageRow(stage, action) {
	const label = s.stage(stage.number, s.stageNames[stage.number]);
	const skill = stage.effectiveSkill;
	const name = skill.source === "bundled" ? `${skill.name} ${skill.stage}` : skill.name;
	return el("li", "settings-stage", mark(stage.reached ? "m4 12 5 5L20 6" : "M19 12a7 7 0 1 0-14 0 7 7 0 1 0 14 0"), el("div", "", el("strong", "", label), el("div", "settings-stage-facts", stage.reached ? s.reached : s.open, " · ", el("code", "", name))), ...stage.reached ? [] : [action(stage.number, s.start, s.startStage(label))]);
}
function gateDetails(gates) {
	if (gates.length === 0) return el("p", "a-note settings-empty", s.noGates);
	return el("div", "", ...gates.map((gate) => {
		const label = gate.kind === "verify" ? gate.label : s.merge(gate.pipeline);
		const value = gate.kind === "verify" ? el("code", "", gate.command) : el("strong", "", s.mergeModes[gate.mode]);
		return el("dl", "settings-gate", el("dt", "", label), el("dd", "", value), el("dd", "a-hint", el("code", "", gate.source)));
	}));
}
function skillDetails(skills) {
	const assignments = Object.entries(skills);
	if (assignments.length === 0) return el("p", "a-note settings-empty", s.noSkills);
	return el("table", "settings-map", el("thead", "", el("tr", "", el("th", "", s.purpose), el("th", "", s.skill))), el("tbody", "", ...assignments.map(([key, skill]) => el("tr", "", el("td", "", el("code", "", key)), el("td", "", el("code", "", skill))))));
}
function loading() {
	const lines = el("div", "t-placeholder-lines", ...[
		1,
		2,
		3
	].map(() => el("span", "t-placeholder")));
	lines.setAttribute("aria-hidden", "true");
	const busy = el("div", "settings-loading", el("h1", "t-title", s.loading), lines);
	busy.setAttribute("role", "status");
	busy.setAttribute("aria-busy", "true");
	return busy;
}
function failure(cause, next) {
	const note = el("div", "t-message", logo("t-state-logo t-state-logo-error"), el("h1", "t-title t-danger", s.error), el("p", "t-text", next), el("p", "t-work-cause", cause));
	note.setAttribute("role", "alert");
	return note;
}
function appearanceControls(preferences) {
	const t = texts.appearance;
	const status = el("span", "");
	status.setAttribute("role", "status");
	const controls = el("div", "settings-appearance");
	function field(key, values) {
		const select = el("select", "");
		for (const value of values) select.add(new Option(t[value], value));
		select.value = preferences.value[key];
		select.onchange = async () => {
			controls.setAttribute("aria-busy", "true");
			for (const field of controls.querySelectorAll("select")) field.disabled = true;
			status.textContent = t.saving;
			try {
				await preferences.save({
					...preferences.value,
					[key]: select.value
				});
				status.textContent = "";
			} catch (error) {
				select.value = preferences.value[key];
				status.textContent = t.failed(messageOf(error));
			} finally {
				controls.removeAttribute("aria-busy");
				for (const field of controls.querySelectorAll("select")) field.disabled = false;
				select.focus();
			}
		};
		return el("label", "", t[key], select);
	}
	controls.append(field("theme", [
		"system",
		"light",
		"dark"
	]), field("language", [
		"browser",
		"de",
		"en"
	]), status);
	return controls;
}
// src/host/plugin-ui/start/css.ts
const START_CSS = `
.a-dialog.sd-dialog{box-sizing:border-box;width:min(560px,calc(100vw - 16px));height:auto;max-height:calc(100dvh - 8px - min(12vh,96px));align-self:flex-start;margin-top:min(12vh,96px)}
.sd-dialog .a-dlg-head,.sd-dialog .a-dlg-foot{padding:10px 20px}
.sd-dialog .a-dlg-foot{justify-content:flex-end}
.sd-dialog .a-foot-text{overflow-wrap:anywhere}
.sd-dialog .a-foot-text:empty{display:none}
.sd-sub{display:flex;flex-direction:column;gap:2px;flex-grow:1;min-width:0}
.a-dlg-head .sd-sub h2{flex-grow:0}
.sd-target{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.sd-body{flex:1;min-height:0;overflow-y:auto;padding:12px 20px;display:flex;flex-direction:column;gap:10px;overflow-wrap:anywhere}
.sd-body>*{flex-shrink:0;min-width:0;margin:0}
.sd-actions{display:flex;flex-wrap:wrap;gap:4px}
.sd-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;padding:3px;border-radius:8px;background:var(--oxo-muted)}
.sd-mode{min-height:28px;padding:0 6px;border:1px solid var(--oxo-border);border-radius:6px;background:var(--oxo-card);color:var(--oxo-foreground);font:inherit;cursor:pointer;overflow-wrap:anywhere}
.sd-mode:hover{border-color:var(--oxo-primary)}
.sd-mode:disabled{opacity:.7;cursor:default}
.sd-mode[aria-checked=true]{background:var(--oxo-background);color:var(--oxo-foreground);font-weight:600;box-shadow:inset 0 0 0 1px var(--oxo-border),inset 0 -2px 0 var(--oxo-primary)}
.sd-mode:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.sd-section{display:flex;flex-direction:column;gap:8px}
.sd-field{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.sd-field input,.sd-prompt textarea{box-sizing:border-box;width:100%;min-width:0;min-height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font:inherit;font-size:1rem}
.sd-prompt{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:end;gap:4px 8px}
.sd-prompt-label,.sd-summary{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.sd-prompt textarea{grid-column:1 / -1;min-height:94px;padding:6px 8px;resize:vertical;font-family:ui-monospace,monospace;font-size:calc(12rem / 13);line-height:1.5}
.sd-field input:focus-visible,.sd-prompt textarea:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.sd-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.sd-agent{display:flex;align-items:center;gap:6px;color:var(--oxo-foreground)}
.sd-agent select{flex:1;min-width:0}
.sd-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;border:1px solid var(--oxo-border);border-radius:10px;overflow:hidden}
.sd-step{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:32px;box-sizing:border-box;padding:4px 10px;font-size:1rem}
.sd-step+.sd-step{border-top:1px solid var(--oxo-border)}
.sd-step-name{font-weight:500}
.sd-step.sd-step-setup{flex-direction:column;align-items:stretch;gap:6px;padding:8px 10px}
.sd-step-head{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:24px}
.sd-fields.sd-step-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
.sd-dialog .sd-step{display:block;position:relative;padding:0}
.sd-step-summary{display:grid;grid-template-columns:8px minmax(0,1fr) minmax(0,auto);align-items:center;gap:2px 8px;min-height:32px;box-sizing:border-box;padding:4px 9px}
.sd-step-summary{list-style:none;cursor:pointer}
.sd-step-summary::-webkit-details-marker{display:none}
.sd-step-summary::before{content:"";width:6px;height:6px;border:solid var(--oxo-muted-foreground);border-width:0 1px 1px 0;transform:rotate(-45deg)}
.sd-step-details[open]>.sd-step-summary::before{transform:rotate(45deg)}
.sd-step-summary:hover,.sd-step-details[open]>.sd-step-summary{background:var(--oxo-muted)}
.sd-step-summary:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
.sd-step-ordinary .sd-step-summary{padding-right:36px}
.sd-step-switch{position:absolute;top:2px;right:3px;display:grid;place-items:center;width:28px;height:28px;cursor:pointer}
.sd-step-switch input{width:14px;height:14px;margin:0;accent-color:var(--oxo-primary)}
.sd-step-switch:focus-within{outline:2px solid var(--oxo-ring);outline-offset:-2px;border-radius:4px}
.sd-step-details .sd-step-fields{padding:8px 10px 10px}
.sd-fields.sd-agent-fields{grid-template-columns:repeat(3,minmax(0,1fr))}
.sd-why{font-size:calc(12rem / 13);color:var(--oxo-destructive);overflow-wrap:anywhere}
.sd-toast{position:fixed;right:16px;bottom:16px;max-width:min(440px,calc(100vw - 32px));z-index:60;display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 10px 10px 14px;border-radius:10px;border:1px solid var(--oxo-border);background:var(--oxo-card);color:var(--oxo-foreground);font-size:1rem;line-height:1.45}
.sd-toast-text{flex:1 1 200px;min-width:0;overflow-wrap:anywhere}
@media (max-width:479px){
.a-dialog.sd-dialog{margin-top:8px;max-height:calc(100dvh - 16px)}
.sd-body,.sd-dialog .a-dlg-head,.sd-dialog .a-dlg-foot{padding-left:12px;padding-right:12px}
.sd-fields{grid-template-columns:minmax(0,1fr)}
.sd-step-details .sd-step-fields{grid-template-columns:minmax(0,1fr)}
.sd-step-summary{grid-template-columns:8px minmax(0,1fr)}
.sd-summary{grid-column:2}
}
`;
// src/host/plugin-ui/start/parts.ts
/** A failure of a list, in the danger tone, with the worker's message. */
function failureNote(title, message) {
	return el("div", "a-result bad", el("strong", "", title), el("span", "a-error-text", message));
}
/** Session and run configure a start for this entry; arrows move between them. */
function modeSwitch(view, act, busy) {
	const s = texts.start;
	const group = el("div", "sd-modes");
	group.setAttribute("role", "radiogroup");
	group.setAttribute("aria-label", s.modeLabel);
	for (const mode of view.modes) {
		const node = keyed$1(button("sd-mode", () => act.mode(mode), s.modes[mode]), `mode:${mode}`);
		node.setAttribute("role", "radio");
		node.setAttribute("aria-checked", String(mode === view.mode));
		node.disabled = busy;
		node.tabIndex = mode === view.mode ? 0 : -1;
		node.addEventListener("keydown", (event) => {
			if (!event.key.startsWith("Arrow")) return;
			event.preventDefault();
			const next = view.modes.find((other) => other !== mode);
			if (next === void 0) return;
			node.dataset.key = `mode:${next}`;
			act.mode(next);
		});
		group.append(node);
	}
	return group;
}
function worktreeSwitch(view, act) {
	const box = el("input", "");
	box.type = "checkbox";
	box.checked = view.worktree;
	box.dataset.key = "worktree";
	box.addEventListener("change", () => act.worktree(box.checked));
	return el("label", "a-switch", box, texts.start.worktree);
}
function pipelineSection(view, act, expanded) {
	return [
		...pipelineParts(view.pipeline, act, expanded),
		worktreeSwitch(view, act),
		...checksPart(view.checks)
	];
}
function pipelineParts(pipeline, act, expanded) {
	const s = texts.start;
	switch (pipeline.kind) {
		case "loading": return [loadingNote(s.pipelinesLoading)];
		case "empty": return [el("p", "a-result", s.pipelinesEmpty)];
		case "error": return [failureNote(s.pipelinesFailed, `${pipeline.cause} ${s.pipelinesNext}`)];
	}
	const select = el("select", "a-select");
	for (const name of pipeline.names) select.append(new Option(name, name));
	select.value = pipeline.chosen.name;
	select.addEventListener("change", () => act.pipeline(select.value));
	return [el("label", "sd-field", s.pipelineTitle, keyed$1(select, "pipeline")), stepsOf(pipeline, act, expanded)];
}
function summaryOf({ agent, model, effort }) {
	return `${texts.agentName(agent)} · ${texts.start.setup(model, effort)}`;
}
function stepsOf({ coordinator, steps, agents }, act, expanded) {
	const s = texts.start;
	if (coordinator === null) return el("p", "a-hint", s.unusable);
	const list = el("ol", "sd-steps", el("li", "sd-step", roleDetails(coordinator, s.coordinator, agents, act, expanded)), ...steps.map((row) => stepLine(row, agents, act, expanded)));
	list.setAttribute("aria-label", s.stepsLabel);
	return list;
}
function stepLine(row, agents, act, expanded) {
	const name = row.on === null ? texts.start.fixStep(row.id) : row.id;
	return el("li", row.on === null ? "sd-step" : "sd-step sd-step-ordinary", roleDetails(row, name, agents, act, expanded), ...row.on === null ? [] : [stepSwitch(row.id, row.on, act)]);
}
/** The coordinator or a step: collapsed, its summary; expanded, its agent, model and effort. */
function roleDetails(row, name, agents, act, expanded) {
	const summary = el("span", "sd-summary");
	const showSummary = ({ model, effort }) => {
		summary.textContent = summaryOf({
			agent: row.agent,
			model: fieldValue(model),
			effort: fieldValue(effort)
		});
	};
	showSummary(row);
	const details = el("details", "sd-step-details");
	const heading = keyed$1(el("summary", "sd-step-summary", el("span", "sd-step-name", name), summary), `expand:${row.id}`);
	const update = (setup) => {
		showSummary(setup);
		act.setup(row.id, setup);
	};
	details.open = expanded.has(row.id);
	details.append(heading, setupFields(row, update, update, agentField(row, agents, act)));
	heading.addEventListener("click", (event) => {
		event.preventDefault();
		details.open = !details.open;
		act.expand(row.id, details.open);
	});
	return details;
}
/** The installed agents, and the row's own one when it is not installed, so the select can show it. */
function agentField(row, agents, act) {
	const select = document.createElement("select");
	select.className = "a-select";
	for (const agent of agents) select.append(new Option(texts.agentName(agent), agent));
	if (!agents.includes(row.agent)) select.append(new Option(texts.pipelines.notInstalled(texts.agentName(row.agent)), row.agent));
	select.value = row.agent;
	select.addEventListener("change", () => act.role(row.id, select.value));
	return el("label", "sd-field", el("span", "", texts.start.agentLabel), el("span", "sd-agent", agentLogo(row.agent), keyed$1(select, `agent:${row.id}`)));
}
function stepSwitch(id, on, act) {
	const box = el("input", "");
	box.type = "checkbox";
	box.checked = on;
	box.dataset.key = `step:${id}`;
	box.setAttribute("aria-label", texts.start.stepOn(id));
	box.addEventListener("change", () => act.step(id, box.checked));
	return el("label", "sd-step-switch", box);
}
function checksPart(checks) {
	const s = texts.start;
	switch (checks.kind) {
		case "none": return [];
		case "checking": return [loadingNote(s.checking)];
		case "error": return [failureNote(s.checksFailed, checks.cause)];
		case "list": {
			if (checks.missing.length === 0) return [];
			const rows = checks.missing.map(({ label, reason }) => {
				const mark = el("span", "a-pre-mark bad", "✕");
				mark.setAttribute("role", "img");
				mark.setAttribute("aria-label", texts.compose.preMissing);
				return el("div", "a-pre", mark, el("div", "a-pre-text", el("span", "", label), el("span", "a-pre-why", reason)));
			});
			const met = checks.met === 0 ? [] : [el("span", "a-hint", s.met(checks.met))];
			return [el("div", "sd-section", ...rows, ...met)];
		}
	}
}
/** Agent, model and effort, the template and the prompt of a single session, and the switch. */
function singleSection(view, act) {
	const s = texts.start;
	return [
		...[...view.settingsFault === null ? [] : [failureNote(s.settingsFailed, view.settingsFault)], ...view.templatesFailure === null ? [] : [failureNote(s.templatesFailed, view.templatesFailure)]],
		promptPart(view, act, [templatePart(view, act)]),
		agentPart(view, act),
		worktreeSwitch(view, act)
	];
}
/** The talk with the user: the prompt and who answers it. */
function talkSection(view, act) {
	return [
		...view.settingsFault === null ? [] : [failureNote(texts.start.settingsFailed, view.settingsFault)],
		promptPart(view, act, []),
		agentPart(view, act)
	];
}
function agentPart(view, act) {
	const s = texts.start;
	const { agents } = view;
	switch (agents.kind) {
		case "loading": return loadingNote(s.lockAgentsLoading);
		case "error": return failureNote(s.agentsFailed, agents.cause);
		case "none": return failureNote(s.lockNoAgent, s.noAgent);
		case "ok": {
			const select = document.createElement("select");
			select.className = "a-select";
			for (const agent of agents.agents) select.append(new Option(texts.agentName(agent), agent));
			select.value = agents.chosen;
			select.addEventListener("change", () => act.agent(select.value));
			const agent = el("label", "sd-field", el("span", "", s.agentLabel), el("span", "sd-agent", agentLogo(agents.chosen), keyed$1(select, "agent")));
			let model = view.model;
			const changeModel = (value) => {
				model = value;
				act.typed("model", value);
			};
			const changeEffort = (value) => act.typed("effort", value);
			return el("div", "sd-fields", agent, combo({
				label: s.modelLabel,
				key: "model",
				value: model,
				placeholder: s.agentDefault,
				options: agents.offer.models,
				commit: changeModel,
				typed: changeModel
			}), combo({
				label: s.effortLabel,
				key: "effort",
				value: view.effort,
				placeholder: s.agentDefault,
				get options() {
					return effortsFor(agents.offer, model) ?? [];
				},
				commit: changeEffort,
				typed: changeEffort
			}));
		}
	}
}
function templatePart(view, act) {
	const s = texts.start;
	if (view.templatesLoading) return loadingNote(s.lockSettingsLoading);
	if (view.templates.length === 0) return el("span", "a-hint", s.noTemplates);
	const select = document.createElement("select");
	select.className = "a-select";
	select.setAttribute("aria-label", s.templateLabel);
	for (const { key, label } of view.templates) select.append(new Option(label, key));
	if (view.template !== null) select.value = view.template;
	select.addEventListener("change", () => act.template(select.value));
	return keyed$1(select, "template");
}
function promptPart(view, act, templates) {
	const label = el("label", "sd-prompt-label", texts.start.promptLabel);
	label.htmlFor = "sd-prompt";
	const area = el("textarea", "");
	area.id = label.htmlFor;
	area.value = view.prompt;
	area.spellcheck = false;
	area.addEventListener("input", () => act.typed("prompt", area.value));
	return el("div", "sd-prompt", label, ...templates, keyed$1(area, "prompt"));
}
// src/host/plugin-ui/start/dialog.ts
/** A start creates a worktree, tasks and an agent: more than the host's 30 s. */
const START_TIMEOUT_MS = 12e4;
/** How long the line about a start stays, unless it holds the focus or the pointer. */
const NOTICE_MS = 15e3;
let open = null;
const scrim = el("div", "a-scrim");
const viewOf = (d) => startView({
	target: d.target,
	draft: d.draft,
	last: d.last,
	lists: d.lists,
	checks: d.checks,
	faultText: (fault) => settingFaultText(fault, texts)
}, texts);
const worded = (problem) => {
	const { cause, next } = workspaceMessage(problem);
	return `${cause} ${next}`;
};
/** The worker's answer, or why there is none, in words. */
async function ask(method, input) {
	try {
		const answer = await transport.request(method, input);
		return "problem" in answer ? {
			kind: "error",
			cause: worded(answer.problem)
		} : answer;
	} catch {
		return {
			kind: "error",
			cause: texts.start.requestFailed
		};
	}
}
/** Opens the dialog for `target` and asks the worker for its lists; a start still out keeps the dialog it belongs to. */
function openStart(host, target, opener) {
	if (open?.busy === true) return;
	dismissNotice();
	const mine = {
		host,
		target,
		opener,
		draft: EMPTY_DRAFT,
		expanded: /* @__PURE__ */ new Set(),
		last: host.memory.last(),
		lists: {
			pipelines: null,
			settings: null
		},
		checks: null,
		asked: null,
		busy: false,
		failure: null
	};
	open = mine;
	draw();
	const settle = (lists) => {
		if (open !== mine) return;
		mine.lists = {
			...mine.lists,
			...lists
		};
		recheck(mine);
		draw();
	};
	const request = {
		...host.project,
		item: target.id
	};
	if (target.talk !== null) {
		ask(startRequests.startTalk, request).then((answer) => settle(talkLists(answer)));
		return;
	}
	ask(startRequests.startPipelines, host.project).then((pipelines) => settle({ pipelines }));
	ask(startRequests.startSettings, request).then((settings) => settle({ settings }));
}
/** Asks `runs.check` for the pipeline the view names, once per pipeline. */
function recheck(d) {
	const pipeline = viewOf(d).checkFor;
	if (pipeline === null || pipeline === d.asked?.pipeline) return;
	const asked = { pipeline };
	d.asked = asked;
	d.checks = null;
	ask(runsRequests.runsCheck, {
		...d.host.project,
		items: [d.target.id],
		pipeline
	}).then((answer) => {
		if (d.asked !== asked) return;
		d.checks = {
			pipeline,
			answer
		};
		if (open === d) draw();
	});
}
function change(d, draft) {
	d.draft = draft;
	d.failure = null;
	recheck(d);
	draw();
}
/** Sends the start; a refusal comes back in its own words. */
async function send(project, call) {
	const method = {
		run: runsRequests.runsStart,
		session: startRequests.sessionLaunch
	}[call.kind];
	const failed = (message) => ({
		kind: "failed",
		message
	});
	try {
		const answer = await withSkillConsent(async (skillConfirmation) => await transport.request(method, {
			...project,
			...call.request,
			...skillConfirmation === void 0 ? {} : { skillConfirmation }
		}, { timeoutMs: START_TIMEOUT_MS }));
		switch (answer.kind) {
			case "cancelled": return answer;
			case "started": return {
				kind: "started",
				runId: answer.runId
			};
			case "launched": return {
				kind: "started",
				runId: null
			};
			case "refused": return failed(answer.cause);
			case "runner-failed": return failed(answer.code === null ? answer.cause : texts.start.runnerAnswered(answer.code, answer.cause));
			case "no-workspace": return failed(worded(answer.problem));
		}
	} catch (error) {
		return failed(messageOf(error));
	}
}
async function start$1(d) {
	if (d !== open || d.busy) return;
	const { start: call, choice } = viewOf(d);
	if (call === null) return;
	d.busy = true;
	d.failure = null;
	draw();
	const sent = await send(d.host.project, call);
	d.busy = false;
	if (sent.kind === "cancelled") {
		if (open === d) draw();
		return;
	}
	if (sent.kind === "failed") {
		d.failure = sent.message;
		d.asked = null;
		d.checks = null;
		recheck(d);
		if (open === d) draw();
		return;
	}
	d.host.memory.keep(choice);
	close(d);
	const { runId } = sent;
	notice(startedText(call, d.target.id), runId === null ? null : () => d.host.showRun(runId));
}
async function startDirectChange(d) {
	if (d !== open || d.busy) return;
	d.busy = true;
	d.failure = null;
	draw();
	const cause = await launchOperator(d.host.project, "direct-change");
	d.busy = false;
	if (cause === false) {
		draw();
		return;
	}
	if (cause !== null) {
		d.failure = cause;
		draw();
		return;
	}
	close(d);
	notice(texts.settings.started, null);
}
function showStages(d) {
	close(d);
	d.host.showStages();
}
/** What the page says after a start. */
function startedText(call, id) {
	const s = texts.start;
	switch (call.kind) {
		case "run": return s.startedRun(call.request.pipeline, id);
		case "session": return s.startedSession(texts.agentName(call.request.agent), id);
	}
}
/** Closes the dialog; the focus goes back to the button that opened it, or to its successor after a redraw of the page. */
function close(d = open) {
	if (d === null || d !== open || d.busy) return;
	open = null;
	scrim.remove();
	(d.opener.isConnected ? d.opener : document.querySelector(`[data-start="${CSS.escape(d.target.id)}"]`))?.focus();
}
const actions = (d) => ({
	mode: (mode) => change(d, {
		...d.draft,
		mode
	}),
	pipeline: (pipeline) => {
		d.expanded.clear();
		change(d, pickPipeline(d.draft, pipeline));
	},
	step: (id, on) => change(d, pickStep(d.draft, id, on)),
	expand: (id, expanded) => {
		if (expanded) d.expanded.add(id);
		else d.expanded.delete(id);
	},
	role: (id, agent) => change(d, pickRoleAgent(d.draft, id, agent)),
	setup: (id, setup) => {
		d.draft = typeSetup(d.draft, id, setup);
		updateStartAction(d);
	},
	worktree: (worktree) => change(d, {
		...d.draft,
		worktree
	}),
	agent: (agent) => change(d, pickAgent(d.draft, agent)),
	template: (template) => change(d, pickTemplate(d.draft, template)),
	typed: (field, value) => {
		d.draft = {
			...d.draft,
			[field]: value
		};
		updateStartAction(d);
	}
});
function feedback(view) {
	if (view.mode === "pipeline") {
		if (view.pipeline.kind !== "ok") return "";
		if (view.lock === texts.start.lockChecking || view.lock === texts.start.lockChecksFailed) return "";
	} else if (view.agents.kind !== "ok") return "";
	return view.lock ?? "";
}
/** Updates start availability after typing without replacing the input. */
function updateStartAction(d) {
	const view = viewOf(d);
	const text = scrim.querySelector(".a-foot-text");
	const go = scrim.querySelector("[data-key=\"start\"]");
	if (text === null || go === null) throw new Error("start dialog: no foot to update; a bug in src/host/plugin-ui/start/dialog.ts, report it");
	text.textContent = feedback(view);
	go.disabled = view.start === null || d.busy;
}
function head(d) {
	const s = texts.start;
	const title = el("h2", "", s.title);
	title.id = "sd-title";
	const x = button("a-x", () => close(d), "×");
	x.dataset.key = "close";
	x.disabled = d.busy;
	x.setAttribute("aria-label", s.close);
	const target = el("span", "sd-target", `${d.target.id} · ${d.target.title}`);
	target.id = "sd-target";
	return el("div", "a-dlg-head", el("div", "sd-sub", title, target), x);
}
function otherActions(d) {
	const { directChange, stage } = texts.start;
	const action = (key, text, press) => {
		const node = button("a-btn ghost sm", press, text.label);
		node.dataset.key = key;
		node.title = text.hint;
		node.disabled = d.busy;
		return node;
	};
	return el("div", "sd-actions", action("direct-change", directChange, () => void startDirectChange(d)), action("stage", stage, () => showStages(d)));
}
function dialogNode(d) {
	const s = texts.start;
	const view = viewOf(d);
	const act = actions(d);
	const body = el("div", "sd-body", ...view.mode === "talk" ? talkSection(view, act) : [
		modeSwitch(view, act, d.busy),
		otherActions(d),
		...view.mode === "pipeline" ? pipelineSection(view, act, d.expanded) : singleSection(view, act)
	]);
	body.inert = d.busy;
	if (d.failure !== null) {
		const box = el("div", "a-result bad", el("strong", "", s.errorTitle), el("span", "a-error-text", d.failure), el("span", "", s.retryStart));
		box.setAttribute("role", "alert");
		box.dataset.key = "failure";
		box.tabIndex = -1;
		body.append(box);
	}
	const label = s.go[view.mode];
	const go = button("a-btn", () => void start$1(d), ...d.busy ? [el("span", "a-spin"), s.starting] : [label]);
	go.dataset.key = "start";
	go.disabled = view.start === null || d.busy;
	if (d.busy) go.setAttribute("aria-busy", "true");
	const cancel = button("a-btn ghost", () => close(d), s.cancel);
	cancel.dataset.key = "cancel";
	cancel.disabled = d.busy;
	const footText = el("span", "a-foot-text", d.busy ? s.starting : feedback(view));
	footText.setAttribute("role", "status");
	const dialog = el("div", "a-dialog sd-dialog", head(d), body, el("div", "a-dlg-foot", footText, cancel, go));
	dialog.setAttribute("role", "dialog");
	dialog.tabIndex = -1;
	dialog.setAttribute("aria-modal", "true");
	dialog.setAttribute("aria-labelledby", "sd-title");
	dialog.setAttribute("aria-describedby", "sd-target");
	return dialog;
}
/** Rebuilds the dialog; focus, caret and scroll go over to the new nodes by `data-key`. */
function draw() {
	const d = open;
	if (d === null) return;
	const active = document.activeElement;
	const key = active instanceof HTMLElement && scrim.contains(active) ? active.dataset.key : void 0;
	const caret = active instanceof HTMLInputElement && active.type === "text" || active instanceof HTMLTextAreaElement ? [active.selectionStart, active.selectionEnd] : null;
	const top = scrim.querySelector(".sd-body")?.scrollTop ?? 0;
	scrim.replaceChildren(dialogNode(d));
	if (!scrim.isConnected) document.body.append(scrim);
	const body = scrim.querySelector(".sd-body");
	if (body !== null) body.scrollTop = top;
	const target = [...scrim.querySelectorAll("[data-key]")].find((node) => node.dataset.key === key && !node.matches(":disabled") && node.closest("[inert]") === null) ?? scrim.querySelector("[data-key=\"failure\"]") ?? scrim.querySelector("[data-key=\"close\"]:enabled") ?? scrim.querySelector(".a-dialog");
	if (target === null) throw new Error("start dialog: no dialog to focus; report a bug in src/host/plugin-ui/start/dialog.ts");
	target.focus({ preventScroll: target.dataset.key !== "failure" });
	if (caret !== null && target.dataset.key === key && (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) target.setSelectionRange(caret[0], caret[1]);
}
/** Tab and Shift+Tab stay inside the dialog; Esc closes it. */
function trapKeys(event) {
	const d = open;
	if (d === null) return;
	if (event.key === "Escape") {
		event.preventDefault();
		close(d);
		return;
	}
	if (event.key !== "Tab") return;
	const focusable = [...scrim.querySelectorAll("button,select,input,textarea,summary,[tabindex]")].filter((node) => (node.tabIndex >= 0 || node.tagName === "SUMMARY") && !node.matches(":disabled") && node.closest("[inert]") === null && (node.tagName === "SUMMARY" || node.closest("details:not([open])") === null));
	const first = focusable[0];
	const last = focusable.at(-1);
	if (first === void 0 || last === void 0) {
		event.preventDefault();
		return;
	}
	if (event.shiftKey && (document.activeElement === first || document.activeElement?.matches(".a-dialog"))) {
		event.preventDefault();
		last.focus();
	} else if (!event.shiftKey && document.activeElement === last) {
		event.preventDefault();
		first.focus();
	}
}
/** Wires the keys and the pointer the open dialog answers; the editor calls it once. */
function listenForStart() {
	document.addEventListener("keydown", trapKeys);
	scrim.addEventListener("click", (event) => {
		if (event.target === scrim) close();
	});
}
let noticeNode = null;
let noticeTimer;
function dismissNotice() {
	clearTimeout(noticeTimer);
	noticeNode?.remove();
	noticeNode = null;
}
/** Says what started; after a run it leads to the Runs page. It stays while it holds the focus or the pointer. */
function notice(text, showRun) {
	dismissNotice();
	const s = texts.start;
	const toRuns = showRun === null ? [] : [button("a-btn secondary sm", () => {
		dismissNotice();
		showRun();
	}, s.toRuns)];
	const x = button("a-x", dismissNotice, "×");
	x.setAttribute("aria-label", s.dismiss);
	const node = el("div", "sd-toast", el("span", "sd-toast-text", text), ...toRuns, x);
	node.setAttribute("role", "status");
	document.body.append(node);
	noticeNode = node;
	const later = () => {
		noticeTimer = setTimeout(() => {
			if (node.matches(":hover,:focus-within")) later();
			else dismissNotice();
		}, NOTICE_MS);
	};
	later();
}
// src/host/plugin-ui/style.ts
const editorStyle = `
html, body { margin: 0; height: 100%; }
/* Every scrollbar takes the host's theme colors, so it is dark in a dark theme. */
html { scrollbar-color: var(--oxo-border) transparent; }
/* Page heads stay low: the editor gives its height to the content. */
:root { --t-page-top: 6px; --t-page-side: 28px; --t-head-row: 28px; --t-head-bottom: 6px; --t-page-gap: 10px; }
@media (max-width: 899px) { :root { --t-page-side: 16px; } }
body {
  background: var(--oxo-background);
  color: var(--oxo-foreground);
  font: 1rem/1.45 system-ui, sans-serif;
}
.t-root { height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
.t-root > * { flex: 1; min-height: 0; }
button { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--oxo-ring); outline-offset: -2px; }

.t-center { display: flex; align-items: safe center; justify-content: center; padding: 24px; overflow-y: auto; }
.a-page.t-work-state { padding: 0; overflow: hidden; scrollbar-gutter: auto; }
.t-work-state .t-center { flex: 1; }
.t-work-state .k-actions { padding: 0 var(--t-page-side); }
.t-skeleton { display: flex; flex-direction: column; gap: 10px; padding: 20px 24px; }
.t-placeholder-lines { display: grid; gap: 10px; }
.t-placeholder { height: 12px; border-radius: 4px; background: var(--oxo-secondary); }
@media (prefers-reduced-motion: no-preference) {
  .t-placeholder { animation: t-placeholder-pulse 1.4s ease-in-out infinite; }
}
@keyframes t-placeholder-pulse { 50% { opacity: .45; } }
.t-message { max-width: 440px; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
.t-work-alert { width: 100%; }
.t-state-logo { width: 96px; height: auto; margin-bottom: 4px; }
.t-state-logo-error { filter: grayscale(.7); opacity: .85; }
.t-work-cause { align-self: stretch; margin: 0; padding: 8px 10px; border-radius: 6px; background: var(--oxo-secondary); font: calc(12rem / 13)/1.5 ui-monospace, monospace; overflow-wrap: anywhere; white-space: pre-wrap; }
.t-work-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.t-plugin-log { max-height: 16em; overflow-y: auto; }
.t-title { margin: 0; font-size: calc(18rem / 13); font-weight: 600; }
.t-text { margin: 0; font-size: calc(14rem / 13); line-height: 1.5; }
.t-cause { font-family: ui-monospace, monospace; font-size: calc(12rem / 13); overflow-wrap: anywhere; }
.t-muted { color: var(--oxo-muted-foreground); }
.t-danger { color: var(--oxo-destructive); }
.t-button {
  min-height: 28px; padding: 4px 12px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--oxo-border); background: var(--oxo-card);
}
.t-button:hover { background: var(--oxo-muted); }
.t-button:disabled { cursor: progress; opacity: .7; }
.t-button-main {
  min-height: 40px; padding: 8px 20px; font-size: calc(15rem / 13); font-weight: 600; border-color: transparent;
  background: var(--oxo-primary); color: var(--oxo-primary-foreground, var(--oxo-background));
}
.t-button-main:hover { background: var(--oxo-primary); opacity: .9; }
.t-button:focus-visible { outline: 2px solid var(--oxo-ring); outline-offset: 2px; }
.t-inline-error {
  display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 8px;
  border: 1px solid var(--oxo-destructive);
}
.t-inline-error[hidden] { display: none; }

.t-pages { display: flex; flex-direction: column; }
.t-page { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.t-page[hidden] { display: none; }
.t-page > * { flex: 1; min-height: 0; }
.t-head {
  flex: none; display: grid; align-items: center; gap: 0 8px; padding: 0 12px 0 8px;
  grid-template: "path views divider tabs gear" minmax(40px, auto) / minmax(0, 1fr) auto auto auto auto;
  border-bottom: 1px solid var(--oxo-border);
}
.t-breadcrumbs { grid-area: path; display: flex; align-items: center; gap: 4px; min-width: 0; }
.t-path { display: flex; align-items: center; gap: 2px; min-width: 0; }
.t-path-sep { flex: none; color: var(--oxo-muted-foreground); }
.t-crumb, .t-head-icon, .t-agents, .t-view, .t-tab { border: 0; background: none; color: var(--oxo-muted-foreground); }
.t-crumb { border-radius: 6px; min-width: 0; line-height: 24px; padding: 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.t-crumb[aria-current="page"] { color: var(--oxo-foreground); font-weight: 600; }
button.t-crumb { cursor: pointer; min-width: 24px; }
.t-head-icon {
  flex: none; width: 28px; height: 28px; display: grid; place-items: center;
  padding: 0; border-radius: 6px; cursor: pointer;
}
.t-agents {
  flex: none; display: flex; align-items: center; justify-content: center; gap: 6px;
  min-width: 28px; height: 28px; padding: 0 8px; border-radius: 6px; cursor: pointer;
}
.t-head-actions { grid-area: gear; display: flex; align-items: center; gap: 8px; }
.t-head-icon:hover, .t-agents:hover, button.t-crumb:hover, .t-head-actions [aria-pressed="true"] { background: var(--oxo-accent); color: var(--oxo-foreground); }
.t-head-actions [aria-pressed="true"] { box-shadow: inset 0 -2px 0 var(--oxo-primary); }
.t-head-icon:disabled { visibility: hidden; }
.t-head-actions { position: relative; }
.t-agent-menu {
  position: absolute; z-index: 20; right: 0; top: calc(100% + 4px);
  width: min(340px, calc(100vw - 24px)); box-sizing: border-box;
  max-height: calc(100vh - 60px); overflow-y: auto;
  padding: 4px; background: var(--oxo-card); border: 1px solid var(--oxo-border); border-radius: 10px;
}
.t-agent {
  display: grid; width: 100%; text-align: left; padding: 10px; border: 0; border-radius: 6px;
  background: none; cursor: pointer; overflow-wrap: anywhere;
}
.t-agent:hover, .t-agent:focus-visible, .t-agents[aria-expanded=true] { background: var(--oxo-accent); }
.t-agent[aria-disabled=true] { cursor: default; }
.t-agent span { color: var(--oxo-muted-foreground); }
.t-agent span + span:not(:empty) { margin-top: 6px; color: var(--oxo-foreground); }
.t-head-feedback:has(> [hidden] + :empty) { display:none; }
.t-head-feedback { overflow-wrap: anywhere; max-height: 30vh; overflow-y: auto; }
.t-head-feedback { flex: none; padding: 6px 12px; border-bottom: 1px solid var(--oxo-border); }
.t-head-feedback[hidden] { display: none; }
.t-head .k-icon {
  width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor;
  stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round;
}
.t-views { grid-area: views; display: flex; gap: 2px; padding: 2px; border-radius: 8px; background: var(--oxo-secondary); }
.t-view {
  display: flex; align-items: center; gap: 5px; height: 24px; padding: 0 8px;
  border-radius: 6px; font-size: .92em; cursor: pointer;
}
.t-view[aria-selected="true"] { background: var(--oxo-background); color: var(--oxo-foreground); font-weight: 600; box-shadow: 0 0 0 1px var(--oxo-border); }
.t-divider { grid-area: divider; width: 1px; height: 18px; background: var(--oxo-border); }
.t-tabs { grid-area: tabs; display: flex; align-self: stretch; gap: 4px; }
.t-tab {
  display: flex; align-items: center; gap: 6px; padding: 0 10px; min-height: 40px;
  border-bottom: 2px solid transparent; margin-bottom: -1px; cursor: pointer;
}
.t-view:hover, .t-tab:hover, .t-tab[aria-selected="true"] { color: var(--oxo-foreground); }
.t-tab[aria-selected="true"] { font-weight: 600; border-bottom-color: var(--oxo-primary); }
.t-count { font-size: .85em; font-weight: 400; font-variant-numeric: tabular-nums; color: var(--oxo-muted-foreground); }
.t-count:empty, .t-views[hidden], .t-divider[hidden] { display: none; }
.t-waiting {
  display: flex; align-items: center; gap: 6px; min-height: 26px; padding: 0 10px 0 8px;
  border: 1px solid var(--oxo-primary); border-radius: 999px;
  background: color-mix(in srgb, var(--oxo-primary) 12%, transparent);
  color: var(--oxo-foreground); cursor: pointer; font-weight: 600; white-space: nowrap;
}
.t-waiting:hover { background: color-mix(in srgb, var(--oxo-primary) 22%, transparent); }
.t-waiting-count { font-variant-numeric: tabular-nums; }
.t-waiting[hidden] { display: none; }
.t-head:has(.t-views[hidden]) { column-gap: 0; }
.t-head:has(.t-views[hidden]) > .t-head-actions { margin-left: 8px; }
@media (width < 420px) {
  .t-head .t-tab { padding: 0 3px; }
  .t-head .t-head-actions { gap: 4px; }
  .t-agents, .t-waiting { padding: 0 4px; }
  .t-head .t-tabs { flex-wrap: wrap; }
}
@media (width < 640px) {
  .t-head {
    grid-template: "tabs tabs gear" auto "path path views" minmax(34px, auto) / minmax(0, 1fr) auto auto;
    padding: 0 8px;
  }
  .t-head:has(.t-views[hidden]) .t-breadcrumbs { grid-column-end: -1; }
  .t-waiting-label, .t-view-label, .t-divider, .t-path > :not(:last-child) { display: none; }
  .t-tab { padding: 0 8px; }
}
`;
// src/host/plugin-ui/work-state.ts
const t = texts.workStates;
function loadingWork() {
	const label = element("div", "t-muted", t.loading);
	label.setAttribute("role", "status");
	const lines = element("div", "t-placeholder-lines");
	lines.setAttribute("aria-hidden", "true");
	for (const width of [
		70,
		55,
		80,
		40,
		65
	]) {
		const line = element("span", "t-placeholder");
		line.style.width = `${width}%`;
		lines.append(line);
	}
	const busy = el("div", "t-loading", lines);
	busy.setAttribute("aria-busy", "true");
	return el("div", "t-skeleton", label, busy);
}
function emptyWork(project) {
	const message = el("div", "t-message", logo("t-state-logo"), element("h1", "t-title", t.emptyTitle), element("p", "t-text t-muted", t.emptyText));
	const operator = operatorActions(message, project);
	const setup = operator.action("setup", t.setup);
	setup.className = "t-button t-button-main";
	message.append(setup, operator.feedback);
	return el("div", "t-center", message);
}
/** A set-up work store without work items: why the page is empty and where items come from. */
function noWorkItems(workDir, project) {
	const message = el("div", "t-message", logo("t-state-logo"), element("h1", "t-title", t.noItemsTitle));
	if (workDir === null) {
		message.append(element("p", "t-text t-muted", texts.map.trackerEmpty));
		return el("div", "t-center", message);
	}
	const failure = element("p", "t-text t-danger");
	failure.setAttribute("role", "alert");
	const open = button("t-button t-button-main", () => {
		runAction(open, t.openingContext(contextFile), () => openContext(project), failure);
	}, t.openContext(contextFile));
	message.append(element("p", "t-text t-muted", t.noItemsText(workDir, contextFile)), open, failure);
	return el("div", "t-center", message);
}
async function openContext(project) {
	const answer = await transport.request(requests.contextOpen, project);
	if (answer.kind === "error") throw new Error(answer.cause);
	if (answer.kind === "no-workspace") {
		const { cause, next } = workspaceMessage(answer.problem);
		throw new Error(`${cause} ${next}`);
	}
}
function unreadableWork(cause, reload) {
	const notice = el("div", "t-message t-work-alert", logo("t-state-logo t-state-logo-error"), element("h1", "t-title t-danger", t.errorTitle), element("p", "t-text", t.errorText), element("p", "t-text t-work-cause", cause));
	notice.setAttribute("role", "alert");
	const retry = button("t-button t-button-main", () => {
		runAction(retry, t.readingAgain, reload, failure);
	}, t.retry);
	const log = button("t-button", () => {
		if (!output.hidden) {
			output.hidden = true;
			log.setAttribute("aria-expanded", "false");
			return;
		}
		runAction(log, t.openingLog, async () => {
			const lines = await transport.request(requests.pluginLog, {});
			output.textContent = lines.trim() || t.emptyLog;
			output.hidden = false;
			log.setAttribute("aria-expanded", "true");
		}, failure);
	}, t.log);
	const output = element("pre", "t-work-cause t-plugin-log");
	output.hidden = true;
	output.tabIndex = 0;
	output.setAttribute("role", "region");
	output.setAttribute("aria-label", t.log);
	log.setAttribute("aria-expanded", "false");
	const failure = element("p", "t-text t-danger");
	failure.setAttribute("role", "alert");
	return el("div", "t-center", el("div", "t-message", notice, el("div", "t-work-actions", retry, log), output, failure));
}
async function runAction(control, pending, action, failure) {
	const label = control.textContent;
	control.textContent = pending;
	control.disabled = true;
	failure.textContent = "";
	try {
		await action();
	} catch (error) {
		failure.textContent = `${t.actionFailed} ${messageOf(error)}`;
	} finally {
		control.textContent = label;
		control.disabled = false;
	}
}
// src/host/plugin-ui/views.ts
transport.followFontSize(document.documentElement.style);
const root = element("div", "t-root");
document.head.append(element("style", "", transport.theme + editorStyle + MAP_CSS + REQUIREMENTS_CSS + RUNS_CSS + START_CSS + PIPELINES_CSS + SETTINGS_CSS + COMPANION_CSS + SKILL_CONSENT_CSS + COMBO_CSS));
document.body.append(root);
listenForStart();
/** What the editor remembers; null until a content view read the project's stored state. */
let memory = null;
window.addEventListener("pagehide", () => void memory?.flush());
await start();
/** Shows the work of the editor's project; an empty marker file takes the workspace it is first seen in. */
async function start() {
	let folder;
	try {
		folder = await markerFolder(transport, texts.notInEditor);
	} catch (error) {
		root.replaceChildren(errorView(texts.markerErrorTitle, messageOf(error), texts.markerErrorNext(editorMarker)));
		return;
	}
	const loadingFixture = folder === "@fixture:loading";
	let opened;
	try {
		opened = await projectOfMarker(transport, loadingFixture ? null : folder);
	} catch {
		const cause = texts.map.requestFailed;
		root.replaceChildren(errorView(texts.requestErrorTitle, cause, texts.requestErrorNext));
		return;
	}
	let close = showProject(opened.request, loadingFixture);
	followFocus(transport, opened, seen, (project) => {
		close();
		memory?.flush();
		memory = null;
		close = showProject(project, loadingFixture);
	});
}
function showProject(project, loadingFixture) {
	const closed = new AbortController();
	let stop = () => {};
	mountProject(project, closed.signal, loadingFixture).then((close) => {
		if (closed.signal.aborted) close();
		else stop = close;
	}).catch((error) => console.error(error));
	return () => {
		closed.abort();
		stop();
	};
}
async function mountProject(project, closed, loadingFixture) {
	const stored = await storedState(project);
	if (closed.aborted) return () => {};
	let reading = Promise.resolve();
	const reload = () => {
		const next = reading.then(async () => {
			if (closed.aborted) return;
			const work = await readWork(project);
			if (!closed.aborted) mounted.update(work);
		});
		reading = next.catch((error) => console.error(error));
		return next;
	};
	const held = loadingFixture && project.project?.split(/[/\\]/).filter(Boolean).slice(-3).join("/") === "test/fixtures/page-loading";
	const mounted = mountProjectPages(project, stored, reload, held);
	root.replaceChildren(mounted.view);
	const stop = held ? () => {} : followWork(transport, project, reload, seen);
	return () => {
		stop();
		mounted.close();
	};
}
async function readWork(project) {
	let answer;
	try {
		answer = await transport.request(requests.workList, project);
	} catch (error) {
		return {
			kind: "error",
			cause: messageOf(error)
		};
	}
	return answer;
}
function errorView(title, cause, next) {
	const message = element("div", "t-message");
	message.setAttribute("role", "alert");
	message.append(element("h2", "t-title t-danger", title), element("p", "t-text t-cause", cause), element("p", "t-text t-muted", next));
	return centered(message);
}
function centered(content) {
	const view = element("div", "t-center");
	view.append(content);
	return view;
}
/**
* The project editor keeps its pages mounted while the work list updates. The map and list show
* the work store's empty or error state when needed, and the settings tab remains available.
*/
function mountProjectPages(project, stored, reload, loadingFixture) {
	const failure = element("div", "t-banner");
	failure.setAttribute("role", "alert");
	const report = (message) => {
		failure.textContent = message ?? "";
		failure.hidden = message === null;
	};
	report(stored.broken.length === 0 ? null : stored.broken.map(texts.memory.loadFailed).join(" "));
	const kept = createEditorMemory(stored.state, (state) => saveState(project, state), (reason) => report(reason === null ? null : texts.memory.saveFailed(reason)));
	memory = kept;
	const pages = {
		workState: element("div", "t-page"),
		map: element("div", "t-page"),
		list: element("div", "t-page"),
		runs: element("div", "t-page"),
		settings: element("div", "t-page"),
		companion: element("div", "t-page")
	};
	let shown = initialEditorPage(stored.savedPage, window.innerWidth, transport.identity);
	const initial = editorLocation(shown);
	let work = null;
	const projectName = project.project?.split(/[/\\]/).filter(Boolean).at(-1) ?? texts.map.kinds.project;
	const view = element("div", "t-pages");
	const head = createEditorHead(projectName, shown, (page) => {
		if (page === "settings") openSettings(null);
		else turn(page);
	}, project);
	const showShown = () => {
		const destination = editorLocation(shown);
		const visible = pages[destination.page === "work" ? work?.kind === "content" ? destination.view : "workState" : destination.page];
		for (const page of Object.values(pages)) page.hidden = page !== visible;
	};
	const companion = mountCompanion(pages.companion, project);
	const enterCompanion = () => {
		if (!loadingFixture) companion.enter();
	};
	let runs = null;
	const enterRuns = () => {
		if (!loadingFixture) runs?.enter();
	};
	const settings = mountSettings(pages.settings, project, initial.page === "settings" ? initial.section : null, rememberSettingsPage);
	function rememberSettingsPage(section) {
		const page = section === "pipelines" ? "pipelines" : "settings";
		if (page !== shown) reveal(page);
	}
	function openSettings(section) {
		const entering = editorLocation(shown).page !== "settings";
		settings.select(section);
		rememberSettingsPage(section);
		if (entering && !loadingFixture) settings.reload();
	}
	function reveal(page) {
		shown = page;
		showShown();
		head.turn(page);
		kept.remember({ page });
		kept.flush();
	}
	function turn(page) {
		if (page === shown) return;
		reveal(page);
		if (page === "runs") enterRuns();
		if (page === "companion") enterCompanion();
	}
	const starts = {
		project,
		memory: {
			last: () => kept.state().startChoice,
			keep: (startChoice) => kept.remember({ startChoice })
		},
		showRun: (runId) => {
			if (shown !== "runs") reveal("runs");
			runs?.show(runId);
		},
		showStages: () => openSettings("stages")
	};
	const start = (target, opener) => openStart(starts, target, opener);
	let map = null;
	let list = null;
	const loading = setTimeout(() => pages.workState.append(loadingWork()), 300);
	head.showWorkViews(false);
	function mountWork(answer) {
		head.updateProject(answer.project);
		map = mountMap(pages.map, {
			project,
			name: answer.project,
			items: answer.items,
			todos: answer.todos,
			settings: stored.settings,
			reload: answer.refreshable === true ? reload : null,
			showPath: head.updateMapPath,
			showWaitingCount: head.updateWaitingCount,
			start,
			composeRun: (items) => {
				turn("runs");
				runs?.compose(items);
			}
		});
		list = requirementsPage(project, answer, {
			memory: kept.state().list,
			keep: (list) => kept.remember({ list }),
			start
		});
		pages.list.append(list.view);
	}
	function closeWork() {
		map?.close();
		map = null;
		list = null;
		pages.map.replaceChildren();
		pages.list.replaceChildren();
		head.updateMapPath([{ label: projectName }], null);
		head.updateWaitingCount(null);
	}
	function drawWorkState(answer) {
		const wrapper = element("div", "a-page t-work-state");
		if ("refreshable" in answer && answer.refreshable === true) {
			const failure = element("span", "k-fail");
			failure.setAttribute("role", "alert");
			wrapper.append(el("div", "k-actions", ...refreshControls(reload, stored.settings.refreshSeconds, (refreshSeconds) => saveMapControls({
				project,
				settings: {
					...stored.settings,
					refreshSeconds
				},
				fail: failure
			}), failure), failure));
		}
		wrapper.append(workStateView(answer));
		pages.workState.replaceChildren(wrapper);
	}
	function workStateView(answer) {
		switch (answer.kind) {
			case "error": return unreadableWork(answer.cause, reload);
			case "not-set-up": return emptyWork(project);
			case "empty": return noWorkItems(answer.workDir, project);
			case "no-workspace": {
				const { cause, next } = workspaceMessage(answer.problem);
				return errorView(texts.workspaceErrorTitle, cause, next);
			}
		}
	}
	function updateWork(answer) {
		clearTimeout(loading);
		const previous = work;
		work = answer;
		if (answer.kind === "content") {
			if (previous?.kind === "content" && answer.refreshable === previous.refreshable) {
				head.updateProject(answer.project);
				map?.update(answer.project, answer.items, answer.todos);
				list?.update(answer);
			} else {
				closeWork();
				mountWork(answer);
			}
		} else {
			if (previous?.kind === "content") closeWork();
			if (JSON.stringify(previous) !== JSON.stringify(answer)) drawWorkState(answer);
		}
		head.showWorkViews(answer.kind === "content");
		showShown();
	}
	runs = mountRuns(pages.runs, {
		project,
		run: kept.state().run,
		choose: (run) => kept.remember({ run }),
		showCount: head.updateRunCount,
		compose: {
			last: () => kept.state().lastStart,
			keep: (lastStart) => kept.remember({ lastStart }),
			draft: () => kept.state().composing,
			keepDraft: (composing) => kept.remember({ composing })
		}
	});
	showShown();
	if (shown === "runs") enterRuns();
	else if (!loadingFixture) runs.refreshCount();
	if (shown === "companion") enterCompanion();
	if (!pages.settings.hidden && !loadingFixture) settings.reload();
	view.append(head.view, head.feedback, failure, ...Object.values(pages));
	const mounted = runs;
	return {
		view,
		update(answer) {
			updateWork(answer);
			if (pages.runs.hidden) mounted.refreshCount();
			else mounted.reload();
			if (!pages.settings.hidden && !loadingFixture) settings.reload();
		},
		close() {
			clearTimeout(loading);
			head.close();
			closeWork();
			mounted.close();
			settings.close();
			companion.close();
		}
	};
}
/** Reads the saved view and controls independently of the work store. */
async function storedState(project) {
	const broken = [];
	const map = await readStored(requests.mapSettings, project, broken);
	const editor = await readStored(editorStateRequests.editorState, project, broken);
	const saved = editor?.kind === "state" ? editor.state : null;
	return {
		settings: map?.kind === "settings" ? map.settings : DEFAULT_MAP_SETTINGS,
		state: saved ?? FIRST_EDITOR_STATE,
		savedPage: saved?.page ?? null,
		broken
	};
}
async function readStored(method, project, broken) {
	try {
		const answer = await transport.request(method, project);
		if (answer.kind === "error") broken.push(answer.cause);
		return answer;
	} catch (error) {
		broken.push(`${method}: ${messageOf(error)}`);
		return null;
	}
}
/** Hands the state to the worker; why it was not kept, null when it was. */
async function saveState(project, state) {
	const method = editorStateRequests.editorSaveState;
	try {
		const answer = await transport.request(method, {
			...project,
			state
		});
		if (answer.kind === "saved") return null;
		if (answer.kind === "error") return answer.cause;
		const { cause, next } = workspaceMessage(answer.problem);
		return `${cause} ${next}`;
	} catch {
		return texts.map.requestFailed;
	}
}
