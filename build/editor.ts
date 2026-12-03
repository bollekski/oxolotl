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
// src/host/plugin-worker.contract/map-settings.ts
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
// src/host/plugin-worker.contract/start.ts
const startRequests = {
	startPipelines: "start.pipelines",
	startSettings: "start.settings",
	sessionLaunch: "session.launch",
	sessionsList: "sessions.list"
};
/** Posted by the worker: a single session started or its terminal was closed; ask `sessions.list`. */
const sessionsChanged = "sessions.changed";
// src/host/plugin-worker.contract/editor-state.ts
const editorStateRequests = {
	editorState: "editor.state",
	editorSaveState: "editor.saveState"
};
const editorPages = [
	"map",
	"list",
	"runs",
	"pipelines",
	"settings"
];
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
// src/host/plugin-worker.contract/pipelines.ts
const pipelineRequests = {
	pipelinesSetups: "pipelines.setups",
	pipelinesSave: "pipelines.save"
};
// src/host/plugin-worker.contract/project-settings.ts
const projectSettingsRequests = {
	read: "project.settings",
	launch: "operator.launch"
};
// src/host/plugin-worker.contract/requirements.ts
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
// src/host/plugin-worker.contract/runs.ts
const runsRequests = {
	runsList: "runs.list",
	runsNow: "runs.now",
	runsMerge: "runs.merge",
	runsStart: "runs.start",
	runsOffer: "runs.offer",
	runsCheck: "runs.check",
	runsRead: "runs.read"
};
// src/host/plugin-worker.contract/index.ts
/** How often the editor renews `work.watch`; the worker ends a watch unrenewed for three times as long. */
const WATCH_RENEWAL_MS = 6e4;
/** What the worker posts to the editor on its own. */
const events = {
	workChanged: "work.changed",
	/** An agent moved to another work item, or its place became unclear or clear again; ask `work.live`. */
	focusChanged: "focus.changed"
};
const requests = {
	workList: "work.list",
	workWatch: "work.watch",
	projectFocused: "project.focused",
	contextOpen: "context.open",
	mapSettings: "map.settings",
	mapSaveSettings: "map.saveSettings",
	itemOpen: "item.open",
	workLive: "work.live",
	terminalFocus: "terminal.focus",
	terminalPeek: "terminal.peek"
};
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
// src/host/plugin-ui/texts/en.ts
/** Orca's names of the agents it starts, as roles and `agents.list` name them. */
const AGENT_NAMES = /* @__PURE__ */ new Map([
	["claude", "Claude"],
	["codex", "Codex"],
	["antigravity", "Antigravity"],
	["agy", "Antigravity"]
]);
const pluginSettings$1 = `Orca under Settings › Plugins › ${name}`;
const en = {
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
		saveFailed: "Not saved"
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
		requestFailed: `The plugin ran into an error; its log in Orca names the cause. Check that the ${name} plugin is active in Orca, then open this editor again.`,
		started: (start) => `Started ${start}`,
		dateTime: (at) => `${at.year}-${at.month}-${at.day} ${at.time}`,
		state: {
			running: "running",
			finished: "finished",
			stopped: "stopped",
			unknown: "unknown",
			unreadable: "Orca unreadable"
		},
		merged: "merged",
		runUnder: (ancestor, count) => `${ancestor} · ${count} ${count === 1 ? "work item" : "work items"}`,
		runMixed: (first, more) => `${first} + ${more} more`,
		tasksTitle: "Tasks",
		noTasks: "The run holds no task.",
		tasksOrder: "Work item · step, in the order the run was planned; state from Orca.",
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
		runHint: "in Orca",
		showTerminal: "Show terminal",
		terminalHint: "Brings the coordinator's tab to the front. Steer the run there.",
		terminalNotFocused: "Orca did not move to the terminal; another view took the focus. Try again.",
		merge: "Merge",
		merging: "Merging …",
		mergeHint: "Merges the run's branch into the branch it started from",
		closeToMerge: "Every task is done. Close the coordinator's terminal, then merge.",
		mergeDone: (branch, base) => `Merged ${branch} into ${base}.`,
		conflict: (branch, base) => `${branch} conflicts with ${base}`,
		conflictNext: (base) => `Nothing changed. Merge into ${base} by hand and resolve these files.`,
		runUnknown: (run) => `Orca no longer knows the run ${run}, for example after a restart, so the state of its tasks is gone.`,
		runUnreadable: (cause) => `Orca's state of the run is unreadable: ${cause} The page asks again in 5 s.`,
		titlesUnreadable: (cause) => `Titles not read: ${cause}`,
		actionFailed: (action) => `${action} failed`
	},
	compose: {
		open: "Compose run",
		title: "Compose run",
		close: "Close",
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
		starting: "Starting …",
		errorTitle: "Start failed",
		runnerAnswered: (code, cause) => `Orca answered ${code}: ${cause}`,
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
	settings: {
		tab: "Settings",
		loading: "Reading project settings…",
		error: "Project settings could not be read.",
		errorNext: "Fix the indicated file or check the plugin log, then reopen Settings.",
		uninitialized: "Showing default values. Run oxo init in the project root or choose Set up.",
		setup: "Set up",
		createPipeline: "Create pipeline",
		backend: "Backend",
		localBackend: "Local",
		skillset: "Skillset",
		size: "Size",
		risk: "Risk",
		unset: "Unset",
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
			6: "Principles and gates",
			7: "Rule packages"
		},
		noStages: "No stages selected.",
		reached: "Reached",
		open: "Open",
		start: "Start",
		startStage: (stage) => `Start stage ${stage}`,
		stageUnavailable: (number) => `Stage ${number} is no longer open. Reopen Settings to see the current stages.`,
		gates: "Gates",
		noGates: "No gates configured.",
		merge: (pipeline) => `Merge · ${pipeline}`,
		mergeModes: {
			auto: "Automatic",
			human: "Manual"
		},
		skills: "Skill mapping",
		noSkills: "No skills mapped.",
		starting: "Starting operator…",
		started: "Operator started.",
		launchFailed: "The operator could not start.",
		launchNext: "Check the plugin's operator settings and try again.",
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
			single: "Start session"
		},
		starting: "Starting …",
		modeLabel: "What to start",
		modes: {
			pipeline: "Run",
			single: "Session"
		},
		modeHint: {
			pipeline: "Run the selected pipeline steps for this entry.",
			single: "Start an agent session for this entry with your choice of agent, model and prompt."
		},
		override: {
			label: "Override",
			hint: "Start an operator session to make a direct change to the project."
		},
		stage: {
			label: "Stage",
			hint: "Open Settings to start an open project stage."
		},
		pipelineTitle: "Pipeline",
		pipelineLabel: "Choose pipeline",
		pipelinesLoading: "Reading pipelines and agents …",
		pipelinesFailed: "Pipelines not readable",
		coordinator: "Coordinator",
		stepsLabel: "Steps of the pipeline",
		setup: (model, effort) => `${model ?? "default model"} · ${effort ?? "default effort"}`,
		unusable: "The preconditions say why this pipeline cannot be used.",
		installed: "Installed agents",
		noneInstalled: "none",
		agentsFailed: "Agents not readable",
		stepsHint: "Tick the steps this run takes. The fix step runs when a verify finds the entry unmet. Model and effort apply to this run only; the page Pipelines changes them for good.",
		stepOn: (step) => `Run step ${step}`,
		fixStep: (step) => `${step} · on findings`,
		noEffort: (agent) => `${agent} takes no effort; its model carries the level`,
		worktree: "Create worktree",
		worktreeHint: {
			pipeline: "The run works in a new worktree on a branch of its own; without it, in this checkout on its current branch.",
			single: "The session works in a new worktree on a branch of its own; without it, in this workspace."
		},
		checksTitle: "Preconditions",
		checking: "Checking the preconditions …",
		checksFailed: "Preconditions cannot be checked",
		allMet: (n) => n === 1 ? "The precondition is met." : `All ${n} preconditions met.`,
		met: (n) => `${n} more met.`,
		notBuilt: (delivery) => `It is ${delivery}; a run without a build step starts only for a built entry.`,
		agentLabel: "Agent",
		modelLabel: "Model",
		effortLabel: "Effort",
		agentDefault: "agent's default",
		showOptions: (field) => `Show suggestions for ${field}`,
		templateLabel: "Template",
		templateSetting: "Start session (setting)",
		templateStep: (step, pipeline) => `Step ${step} of pipeline ${pipeline}`,
		noTemplates: "No template readable. Write the prompt yourself.",
		templatesFailed: "Step templates not readable",
		settingsFailed: "Plugin settings not usable",
		promptLabel: "Prompt",
		promptHint: "Filled from the template; you can change it. Another template refills it.",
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
		lockSettingsLoading: "Waiting for the templates …",
		lockEffort: "Effort needs a model: enter one or clear the effort.",
		lockPrompt: "The prompt is empty.",
		noAgent: "Orca lists no agent this plugin starts. Install one and reopen the dialog.",
		errorTitle: "Not started",
		runnerAnswered: (code, cause) => `Orca answered ${code}: ${cause}`,
		startedRun: (pipeline, id) => `Started a run with pipeline ${pipeline} over ${id}.`,
		startedSession: (agent, id) => `Started a session with ${agent} for ${id}, in a new tab.`,
		toRuns: "To the Runs",
		sessionsFailed: (reason) => `Single sessions not read, their badges may be missing. ${reason}`,
		dismiss: "Dismiss notice",
		requestFailed: "The plugin ran into an error; its log in Orca names the cause. Reopen the dialog."
	},
	loading: "Reading the work store…",
	setUp: {
		title: "Let's set up this project",
		intro: `This project isn't set up for ${name} yet. That takes a few minutes. All you need is an idea of what you want to build, or a project that already exists.`,
		steps: "Click the button and an agent session opens next to this view. It asks which skillset you work with and whether your work lives as files in the repo or in an issue tracker. Then it walks you through the North Star, what you build and for whom, and the sizing, how big and risky it is, and from that recommends the further stages. As soon as the settings are written, the map, runs and pipelines show up right here.",
		action: "Start setup",
		starting: "Opening the session…",
		started: "The session is open. Answer its questions; this view switches by itself once setup is done.",
		failed: "The session didn't open."
	},
	emptyTitle: "No work items yet.",
	emptyDescription: (workDir, contextFile) => `Work items are read from ${workDir}/, the work root named in ${contextFile}. They appear here as soon as the first one exists.`,
	openContext: (contextFile) => `Open ${contextFile}`,
	openingContext: (contextFile) => `Opening ${contextFile}…`,
	openContextFailed: (contextFile) => `${contextFile} did not open.`,
	storeErrorTitle: "The work store could not be read.",
	storeErrorNext: "Fix the file, then open this editor again.",
	requestErrorTitle: "The list could not be loaded.",
	requestErrorNext: "Look at the plugin's log in Orca, then open this editor again.",
	workspaceErrorTitle: "It is unclear which project this editor shows.",
	noFocusedWorkspace: "Orca shows no workspace.",
	noFocusedWorkspaceNext: "Open the project's workspace in Orca, then this editor again.",
	ambiguousWorkspace: (count, name, branch) => `Orca lists ${count} workspaces named "${name}" on branch "${branch}", so the focused project is unclear.`,
	ambiguousWorkspaceNext: (marker) => `Write the project's absolute folder into ${marker} and open it again.`,
	unlistedWorkspace: (path) => `Orca lists no workspace at ${path}, the folder the marker file names.`,
	unlistedWorkspaceNext: "Add the folder to Orca as a project, or correct the marker file.",
	markerErrorTitle: "The marker file could not be read.",
	notInEditor: "This page runs only as Orca's editor for the marker file.",
	markerErrorNext: (marker) => `Open ${marker} in Orca again.`,
	kinds: {
		epic: "Epic",
		feature: "Feature",
		story: "Story",
		bug: "Bug",
		todo: "Todo",
		debt: "Debt"
	},
	requirements: {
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
			openHint: "A click opens the file in Orca's editor"
		},
		check: {
			title: (errors, warnings) => `The check reports ${errors === 1 ? "1 error" : `${errors} errors`} and ${warnings === 1 ? "1 warning" : `${warnings} warnings`}`,
			hint: "A click on a message opens the file.",
			failed: "The check of the work store failed",
			severity: {
				error: "Error",
				warning: "Warning"
			},
			findings: {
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
			}
		},
		uncommitted: {
			title: (count, workDir) => count === 1 ? `1 uncommitted file under ${workDir}/` : `${count} uncommitted files under ${workDir}/`,
			hint: `${name} commits nothing. The button opens Orca's Source Control, or closes it if it is open.`,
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
			description: "Idea, bug and debt start an agent session in a new tab, with the prompt from the plugin settings.",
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
			promptEmpty: (setting) => `The setting ${setting} is empty. Fill it in with a prompt that holds {text} in ${pluginSettings$1}.`,
			promptWithoutText: (setting) => `The setting ${setting} holds no {text}, so what you typed would be lost. Add {text} in ${pluginSettings$1}.`,
			notText: (setting) => `The setting ${setting} is no text. Correct it in ${pluginSettings$1}.`,
			unknownAgent: (value, known) => `The setting agent is "${value}", expected one of ${known.join(", ")}. Correct it in ${pluginSettings$1}.`,
			effortWithoutModel: (effort, model) => `The setting ${effort} is set but ${model} is empty: an effort needs a model. Fill in ${model} or empty ${effort} in ${pluginSettings$1}.`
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
		requestFailed: `The plugin ran into an error; its log in Orca names the cause. Look at the plugin's log in Orca, then open ${editorMarker} again.`
	},
	views: {
		label: "View",
		map: "Map",
		list: "List"
	},
	/** Orca's names of the agents it starts, as the map shows them; a name it does not know stands as it is. */
	agentName: (agent) => AGENT_NAMES.get(agent) ?? agent,
	/** An agent whose kind Orca does not name. */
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
			label: (agent, what, state) => `${agent}: ${what}${state === null ? "" : `, ${state}`}. Click shows the last lines of the terminal.`,
			agents: (count) => count === 1 ? "1 agent" : `${count} agents`,
			failed: (reason) => `Workers of runs not read: ${reason} The map asks again at the next change of an agent; if this stays, look at the plugin's log in Orca.`
		},
		focusFailed: (agent, reason) => `Location of "${agent}" unknown, its logo may sit wrong. ${reason}`,
		agents: {
			title: "Agents",
			count: (count) => `Agents ${count}`,
			hint: "Agents in this workspace without a work item on the map: expand or collapse",
			loading: "Loading agents …",
			empty: "No agent without a work item. Agents you start in Orca appear here.",
			untitled: "Untitled agent",
			noTerminal: "Orca names no terminal, peek not possible",
			failed: (reason) => `Agents not read: ${reason} If Orca names a missing approval, approve ${name} in Orca under Settings › Plugins; the list asks again at the next change of an agent.`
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
		/** The star's id, then what else it tells: its delivery, that it is blocked, its ring. */
		tip: (id, details) => [id, ...details].join(" · "),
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
		trackerErrorNext: "Reload the map after following the step above.",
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
			denied: `Peek needs the approval to read terminals. Approve ${name} in Orca under Settings › Plugins, then open the peek again.`,
			errorTitle: "Terminal not read",
			errorNext: "Close the peek and open it again, or switch to the terminal in Orca's tabs.",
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
			openHint: "Opens the file in Orca's editor",
			openFailed: (id) => `${id} did not open.`,
			close: "Close",
			terminal: "Show terminal",
			terminalHint: "Brings the agent's terminal to the front in Orca",
			terminalFailed: "The terminal did not come to the front. Switch to it in Orca's terminal tabs.",
			terminalNotFocused: "Orca did not move to the terminal; another view took the focus. Try again."
		},
		unknownAnswer: (method) => `plugin.request ${method}: the worker answered in a shape this editor does not know. Run "orca plugin restart local.${name}", then open this editor again.`,
		requestFailed: "The plugin ran into an error; its log in Orca names the cause. Open this editor again."
	}
};
// src/host/plugin-ui/texts/de.ts
const pluginSettings = `Orca unter Einstellungen › Plugins › ${name}`;
const de = {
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
		saveFailed: "Nicht gespeichert"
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
		requestFailed: `Im Plugin ist ein Fehler aufgetreten; sein Log in Orca nennt die Ursache. Prüfen, ob das Plugin ${name} in Orca aktiv ist, dann diesen Editor erneut öffnen.`,
		started: (start) => `Gestartet ${start}`,
		dateTime: (at) => `${at.day}.${at.month}.${at.year} ${at.time}`,
		state: {
			running: "läuft",
			finished: "fertig",
			stopped: "angehalten",
			unknown: "unbekannt",
			unreadable: "Orca nicht lesbar"
		},
		merged: "gemergt",
		runUnder: (ancestor, count) => `${ancestor} · ${count} ${count === 1 ? "Work Item" : "Work Items"}`,
		runMixed: (first, more) => `${first} + ${more} weitere`,
		tasksTitle: "Tasks",
		noTasks: "Der Lauf hat keine Task.",
		tasksOrder: "Work Item · Step, in der geplanten Reihenfolge; Stand von Orca.",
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
		runHint: "in Orca",
		showTerminal: "Terminal zeigen",
		terminalHint: "Holt den Tab des Koordinators nach vorn. Dort wird der Lauf gesteuert.",
		terminalNotFocused: "Orca wechselte nicht zum Terminal; eine andere Ansicht nahm den Fokus. Erneut versuchen.",
		merge: "Mergen",
		merging: "Wird gemergt …",
		mergeHint: "Mergt den Branch des Laufs in den Branch, von dem er startete",
		closeToMerge: "Alle Tasks sind fertig. Das Terminal des Koordinators schließen, dann mergen.",
		mergeDone: (branch, base) => `${branch} in ${base} gemergt.`,
		conflict: (branch, base) => `${branch} steht im Konflikt mit ${base}`,
		conflictNext: (base) => `Nichts geändert. Von Hand in ${base} mergen und diese Dateien auflösen.`,
		runUnknown: (run) => `Orca kennt den Lauf ${run} nicht mehr, etwa nach einem Neustart; der Stand seiner Tasks ist weg.`,
		runUnreadable: (cause) => `Orcas Stand des Laufs ist nicht lesbar: ${cause} Die Seite fragt in 5 s erneut.`,
		titlesUnreadable: (cause) => `Titel nicht gelesen: ${cause}`,
		actionFailed: (action) => `${action} fehlgeschlagen`
	},
	compose: {
		open: "Lauf zusammenstellen",
		title: "Lauf zusammenstellen",
		close: "Schließen",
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
		starting: "Startet …",
		errorTitle: "Start fehlgeschlagen",
		runnerAnswered: (code, cause) => `Orca meldet ${code}: ${cause}`,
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
	settings: {
		tab: "Einstellungen",
		loading: "Projekteinstellungen werden gelesen …",
		error: "Die Projekteinstellungen ließen sich nicht lesen.",
		errorNext: "Die genannte Datei korrigieren oder ins Plugin-Log schauen, dann die Einstellungen erneut öffnen.",
		uninitialized: "Hier stehen die Standardwerte. Im Projektstamm oxo init ausführen oder Einrichten wählen.",
		setup: "Einrichten",
		createPipeline: "Pipeline anlegen",
		backend: "Backend",
		localBackend: "Lokal",
		skillset: "Skillset",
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
			6: "Regelwerk",
			7: "Regelpakete"
		},
		noStages: "Keine Stufen gewählt.",
		reached: "Erreicht",
		open: "Offen",
		start: "Starten",
		startStage: (stage) => `Stufe ${stage} starten`,
		stageUnavailable: (number) => `Stufe ${number} ist nicht mehr offen. Öffne die Einstellungen erneut, um die aktuellen Stufen zu sehen.`,
		gates: "Gates",
		noGates: "Keine Gates festgelegt.",
		merge: (pipeline) => `Merge · ${pipeline}`,
		mergeModes: {
			auto: "Automatisch",
			human: "Von Hand"
		},
		skills: "Zuordnung der Skills",
		noSkills: "Keine Skills zugeordnet.",
		starting: "Operator wird gestartet …",
		started: "Operator gestartet.",
		launchFailed: "Der Operator ließ sich nicht starten.",
		launchNext: "Die Operator-Einstellungen des Plugins prüfen und erneut versuchen.",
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
			single: "Session starten"
		},
		starting: "Startet …",
		modeLabel: "Was starten",
		modes: {
			pipeline: "Lauf",
			single: "Session"
		},
		modeHint: {
			pipeline: "Führe die gewählten Schritte der Pipeline für diesen Eintrag aus.",
			single: "Starte eine Agent-Session für diesen Eintrag mit Agent, Modell und Prompt deiner Wahl."
		},
		override: {
			label: "Override",
			hint: "Starte eine Operator-Session für eine direkte Änderung am Projekt."
		},
		stage: {
			label: "Stufe",
			hint: "Öffne die Einstellungen, um eine offene Projektstufe zu starten."
		},
		pipelineTitle: "Pipeline",
		pipelineLabel: "Pipeline wählen",
		pipelinesLoading: "Pipelines und Agenten werden gelesen …",
		pipelinesFailed: "Pipelines nicht lesbar",
		coordinator: "Koordinator",
		stepsLabel: "Schritte der Pipeline",
		setup: (model, effort) => `${model ?? "Standardmodell"} · ${effort ?? "Standard-Effort"}`,
		unusable: "Die Vorbedingungen sagen, warum diese Pipeline nicht nutzbar ist.",
		installed: "Installierte Agenten",
		noneInstalled: "keiner",
		agentsFailed: "Agenten nicht lesbar",
		stepsHint: "Hak die Schritte an, die dieser Lauf nimmt. Der Fix-Schritt läuft, wenn ein Verify den Eintrag unerfüllt findet. Modell und Effort gelten nur für diesen Lauf; dauerhaft ändert sie die Seite Pipelines.",
		stepOn: (step) => `Schritt ${step} ausführen`,
		fixStep: (step) => `${step} · bei Befunden`,
		noEffort: (agent) => `${agent} nimmt keinen Effort; sein Modell trägt die Stufe`,
		worktree: "Worktree anlegen",
		worktreeHint: {
			pipeline: "Der Lauf arbeitet in einem neuen Worktree auf eigenem Branch; ohne in diesem Checkout auf seinem aktuellen Branch.",
			single: "Die Session arbeitet in einem neuen Worktree auf eigenem Branch; ohne in diesem Workspace."
		},
		checksTitle: "Vorbedingungen",
		checking: "Vorbedingungen werden geprüft …",
		checksFailed: "Vorbedingungen nicht prüfbar",
		allMet: (n) => n === 1 ? "Die Vorbedingung ist erfüllt." : `Alle ${n} Vorbedingungen erfüllt.`,
		met: (n) => `${n} weitere erfüllt.`,
		notBuilt: (delivery) => `Der Eintrag ist ${delivery}; ein Lauf ohne Build-Schritt startet nur für einen gebauten.`,
		agentLabel: "Agent",
		modelLabel: "Modell",
		effortLabel: "Effort",
		agentDefault: "Standard des Agenten",
		showOptions: (field) => `Vorschläge für ${field} zeigen`,
		templateLabel: "Vorlage",
		templateSetting: "Session starten (Einstellung)",
		templateStep: (step, pipeline) => `Schritt ${step} der Pipeline ${pipeline}`,
		noTemplates: "Keine Vorlage lesbar. Schreib den Prompt selbst.",
		templatesFailed: "Vorlagen der Schritte nicht lesbar",
		settingsFailed: "Einstellungen des Plugins nicht nutzbar",
		promptLabel: "Prompt",
		promptHint: "Gefüllt aus der Vorlage; du kannst ihn ändern. Eine andere Vorlage füllt ihn neu.",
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
		lockSettingsLoading: "Wartet auf die Vorlagen …",
		lockEffort: "Effort braucht ein Modell: trag eins ein oder leer den Effort.",
		lockPrompt: "Der Prompt ist leer.",
		noAgent: "Orca listet keinen Agenten, den dieses Plugin startet. Installier einen und öffne den Dialog neu.",
		errorTitle: "Nicht gestartet",
		runnerAnswered: (code, cause) => `Orca antwortete ${code}: ${cause}`,
		startedRun: (pipeline, id) => `Lauf mit der Pipeline ${pipeline} über ${id} gestartet.`,
		startedSession: (agent, id) => `Session mit ${agent} für ${id} gestartet, in einem neuen Tab.`,
		toRuns: "Zu den Läufen",
		sessionsFailed: (reason) => `Einzelne Sessions nicht gelesen, ihre Badges fehlen womöglich. ${reason}`,
		dismiss: "Hinweis schließen",
		requestFailed: "Im Plugin ist ein Fehler aufgetreten; sein Log in Orca nennt die Ursache. Öffne den Dialog neu."
	},
	loading: "Work Store wird gelesen …",
	setUp: {
		title: "Lass uns dieses Projekt einrichten",
		intro: `Dieses Projekt ist noch nicht für ${name} eingerichtet. Das dauert ein paar Minuten. Du brauchst nur eine Vorstellung davon, was du bauen willst, oder ein Projekt, das es schon gibt.`,
		steps: "Klick auf den Knopf, dann öffnet sich neben dieser Ansicht eine Agent-Session. Sie fragt, mit welchem Skillset du arbeitest und ob deine Arbeit als Dateien im Repo oder in einem Issue-Tracker liegt. Dann führt sie dich durch den North Star, also was du baust und für wen, und durch die Größe, also wie groß und riskant es ist, und empfiehlt daraus die weiteren Stages. Sobald die Einstellungen geschrieben sind, erscheinen hier Karte, Läufe und Pipelines.",
		action: "Einrichtung starten",
		starting: "Session wird geöffnet …",
		started: "Die Session ist offen. Beantworte ihre Fragen; sobald die Einrichtung fertig ist, wechselt diese Ansicht von selbst.",
		failed: "Die Session ließ sich nicht öffnen."
	},
	emptyTitle: "Noch keine Work Items.",
	emptyDescription: (workDir, contextFile) => `Work Items kommen aus ${workDir}/, dem Work Root aus ${contextFile}. Sie erscheinen hier, sobald das erste da ist.`,
	openContext: (contextFile) => `${contextFile} öffnen`,
	openingContext: (contextFile) => `${contextFile} wird geöffnet …`,
	openContextFailed: (contextFile) => `${contextFile} ließ sich nicht öffnen.`,
	storeErrorTitle: "Der Work Store ließ sich nicht lesen.",
	storeErrorNext: "Datei korrigieren, dann diesen Editor erneut öffnen.",
	requestErrorTitle: "Die Liste ließ sich nicht laden.",
	requestErrorNext: "Das Log des Plugins in Orca ansehen, dann diesen Editor erneut öffnen.",
	workspaceErrorTitle: "Unklar, welches Projekt dieser Editor zeigt.",
	noFocusedWorkspace: "Orca zeigt keinen Workspace.",
	noFocusedWorkspaceNext: "Den Workspace des Projekts in Orca öffnen, dann diesen Editor erneut.",
	ambiguousWorkspace: (count, name, branch) => `Orca listet ${count} Workspaces namens „${name}“ auf Branch „${branch}“, daher ist das fokussierte Projekt unklar.`,
	ambiguousWorkspaceNext: (marker) => `Den absoluten Ordner des Projekts in ${marker} schreiben und die Datei erneut öffnen.`,
	unlistedWorkspace: (path) => `Orca listet keinen Workspace unter ${path}, dem Ordner aus der Markerdatei.`,
	unlistedWorkspaceNext: "Den Ordner in Orca als Projekt hinzufügen oder die Markerdatei korrigieren.",
	markerErrorTitle: "Die Markerdatei ließ sich nicht lesen.",
	notInEditor: "Diese Seite läuft nur als Orca-Editor der Markerdatei.",
	markerErrorNext: (marker) => `${marker} in Orca erneut öffnen.`,
	kinds: {
		epic: "Epic",
		feature: "Feature",
		story: "Story",
		bug: "Bug",
		todo: "Todo",
		debt: "Schuld"
	},
	requirements: {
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
			openHint: "Klick öffnet die Datei in Orcas Editor"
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
			hint: `${name} committet nichts. Der Knopf öffnet Orcas Source Control oder schließt sie, wenn sie offen ist.`,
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
			description: "Idee, Bug und Schuld starten eine Agent-Session in einem neuen Tab, mit dem Prompt aus den Einstellungen des Plugins.",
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
			promptEmpty: (setting) => `Die Einstellung ${setting} ist leer. Trage in ${pluginSettings} einen Prompt mit {text} ein.`,
			promptWithoutText: (setting) => `Die Einstellung ${setting} enthält kein {text}, die Eingabe ginge verloren. Ergänze {text} in ${pluginSettings}.`,
			notText: (setting) => `Die Einstellung ${setting} ist kein Text. Korrigiere sie in ${pluginSettings}.`,
			unknownAgent: (value, known) => `Die Einstellung agent ist „${value}“, erwartet eines von ${known.join(", ")}. Korrigiere sie in ${pluginSettings}.`,
			effortWithoutModel: (effort, model) => `Die Einstellung ${effort} ist gesetzt, ${model} aber leer: Ein Effort braucht ein Model. Setze ${model} oder leere ${effort} in ${pluginSettings}.`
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
		requestFailed: `Im Plugin ist ein Fehler aufgetreten; sein Log in Orca nennt die Ursache. Öffne ${editorMarker} neu.`
	},
	views: {
		label: "Ansicht",
		map: "Karte",
		list: "Liste"
	},
	agentName: en.agentName,
	unknownAgent: "Agent",
	map: {
		reviewSign: "◎ Review offen",
		reviewsOpen: (count) => count === 1 ? "◎ 1 Review offen" : `◎ ${count} Reviews offen`,
		reviewsHint: "Springt zum nächsten Stern mit offenem Review",
		composeRunHint: "Stellt einen Lauf aus den offenen Stories dieses Features zusammen",
		badge: {
			session: "Session",
			live: (what, state) => state === null ? what : `${what} · ${state}`,
			label: (agent, what, state) => `${agent}: ${what}${state === null ? "" : `, ${state}`}. Ein Klick zeigt die letzten Zeilen des Terminals.`,
			agents: (count) => count === 1 ? "1 Agent" : `${count} Agenten`,
			failed: (reason) => `Worker der Läufe nicht gelesen: ${reason} Die Karte fragt bei der nächsten Änderung eines Agenten erneut; bleibt das, das Log des Plugins in Orca ansehen.`
		},
		focusFailed: (agent, reason) => `Ort von „${agent}“ unbekannt, sein Logo kann falsch sitzen. ${reason}`,
		agents: {
			title: "Agenten",
			count: (count) => `Agenten ${count}`,
			hint: "Agenten in diesem Workspace ohne Work Item auf der Karte: ein- oder ausklappen",
			loading: "Lädt die Agenten …",
			empty: "Kein Agent ohne Work Item. Agenten, die du in Orca startest, erscheinen hier.",
			untitled: "Agent ohne Titel",
			noTerminal: "Orca nennt kein Terminal, Einblick nicht möglich",
			failed: (reason) => `Agenten nicht gelesen: ${reason} Nennt Orca eine fehlende Freigabe, ${name} in Orca unter Einstellungen › Plugins freigeben; die Liste fragt bei der nächsten Änderung eines Agenten erneut.`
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
		tip: (id, details) => [id, ...details].join(" · "),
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
		trackerErrorNext: "Führe den genannten Schritt aus und lade die Karte neu.",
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
			denied: `Einblick braucht die Freigabe, Terminals zu lesen. Gib ${name} in Orca unter Einstellungen › Plugins frei, dann öffne den Einblick erneut.`,
			errorTitle: "Terminal nicht gelesen",
			errorNext: "Schließ den Einblick und öffne ihn erneut, oder wechsle in Orcas Tabs zum Terminal.",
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
			openHint: "Öffnet die Datei in Orcas Editor",
			openFailed: (id) => `${id} ließ sich nicht öffnen.`,
			close: "Schließen",
			terminal: "Terminal zeigen",
			terminalHint: "Holt das Terminal des Agenten in Orca nach vorn",
			terminalFailed: "Das Terminal kam nicht nach vorn. Wechsle in Orcas Terminal-Tabs zu ihm.",
			terminalNotFocused: "Orca wechselte nicht zum Terminal; eine andere Ansicht nahm den Fokus. Erneut versuchen."
		},
		unknownAnswer: (method) => `plugin.request ${method}: Der Worker antwortet in einer Form, die dieser Editor nicht kennt. „orca plugin restart local.${name}“ ausführen, dann diesen Editor erneut öffnen.`,
		requestFailed: "Im Plugin ist ein Fehler aufgetreten; sein Log in Orca nennt die Ursache. Diesen Editor erneut öffnen."
	}
};
// src/host/plugin-ui/texts/index.ts
/** The texts for Orca's UI language, a BCP-47 tag such as de-DE; English for any other. */
function textsFor(locale) {
	return locale.split("-")[0]?.toLowerCase() === "de" ? de : en;
}
// src/host/plugin-ui/frame.ts
const frame = orca;
const texts = textsFor(orca.locale);
function messageOf(error) {
	return error instanceof Error ? error.message : String(error);
}
// src/host/plugin-ui/editor-head.ts
function createEditorHead(name, initial, pick) {
	let project = name;
	let current = initial;
	let mapPath = [{ label: project }];
	let backToParent = null;
	const back = button("t-back", () => backToParent?.(), texts.map.backArrow);
	back.title = texts.map.back;
	back.setAttribute("aria-label", texts.map.back);
	const path = element("nav", "t-path");
	const actions = element("div", "t-views");
	actions.setAttribute("role", "tablist");
	actions.setAttribute("aria-label", texts.views.label);
	const tabs = new Map(editorPages.map((page) => {
		const label = tabLabel(page);
		const tab = button("t-view", () => pick(page), label);
		tab.title = label;
		tab.setAttribute("role", "tab");
		actions.append(tab);
		return [page, tab];
	}));
	const view = el("header", "t-head", el("div", "t-breadcrumbs", back, path), actions);
	function drawPath() {
		const active = current === "map" ? mapPath : [{ label: project }];
		back.disabled = current !== "map" || backToParent === null;
		const fullPath = active.map(({ label }) => label).join(` ${texts.map.crumbSep} `);
		path.title = fullPath;
		path.setAttribute("aria-label", `${texts.map.crumbs} · ${fullPath}`);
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
	function show(page) {
		current = page;
		for (const [key, tab] of tabs) tab.setAttribute("aria-selected", String(key === page));
		drawPath();
	}
	show(initial);
	return {
		view,
		turn(page) {
			show(page);
			tabs.get(page)?.focus();
		},
		updateProject(name) {
			project = name;
			drawPath();
		},
		updateMapPath(path, back) {
			mapPath = path;
			backToParent = back;
			if (current === "map") drawPath();
		}
	};
}
function separator(text) {
	const node = element("span", "t-path-sep", text);
	node.setAttribute("aria-hidden", "true");
	return node;
}
function tabLabel(page) {
	switch (page) {
		case "runs": return texts.runs.tab;
		case "pipelines": return texts.pipelines.tab;
		case "settings": return texts.settings.tab;
		default: return texts.views[page];
	}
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
// src/host/plugin-ui/editor-project.ts
/** How long the editor rests after taking in a change before it takes in the next. */
const REFRESH_REST_MS = 2e3;
/** How long a new focus must hold before the editor takes it as the workspace it is seen in. */
const FOCUS_SETTLE_MS = 1e3;
/** The project folder the marker file holds, null for an empty one. */
async function markerFolder(orca, notInEditor) {
	if (orca.document === void 0) throw new Error(notInEditor);
	const { content } = await orca.document.get();
	const text = content.kind === "text" ? content.text.trim() : "";
	return text === "" ? null : text;
}
/**
* The project of an editor on a marker file holding `folder`. An empty file means the project of
* the focused workspace, which the editor asks for once and then names in each request: the focus
* moves on while Orca keeps the editor.
*/
async function projectOfMarker(orca, folder) {
	if (folder !== null) return {
		marker: "folder",
		request: { project: folder }
	};
	return focusedProject(orca);
}
async function focusedProject(orca) {
	const answer = await orca.plugin.request(requests.projectFocused, {});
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
* Orca may still name the workspace left behind, so an editor that is on screen while Orca focuses
* another workspace shows that workspace's project, and `moved` hears it. Once a focus held
* `FOCUS_SETTLE_MS` while the editor was on screen, the editor keeps its project: a later focus
* is the user working elsewhere, and a hidden frame may still count as on screen.
*/
function followFocus(orca, opened, seen, moved) {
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
			next = await focusedProject(orca);
		} catch (error) {
			console.error(`${requests.projectFocused} failed: ${reasonOf$1(error)}`);
			return;
		}
		if (next.workspace === null) return;
		settle();
		if (next.request.project !== own.request.project) moved(next.request);
	}, 0, seen);
	const focusChanges = orca.on("workspace.changed", ({ context }) => {
		if (context?.workspaceId === void 0) return;
		focus = context.workspaceId;
		check.ask();
	});
	function settle() {
		settled = true;
		focusChanges.dispose();
	}
}
/**
* Watches the project's work store through the worker and calls `refresh` at once and after each
* change, until the returned function is called. The renewal keeps the worker busy, so Orca does
* not stop it while the editor is open; should Orca stop it anyway, the next renewal starts it with
* a new watch, and `refresh` catches up.
*/
function followWork(orca, project, refresh, seen) {
	let stopped = false;
	let watch;
	let failed = false;
	/** Whether changes may have passed unheard since the renewal before. */
	const renew = async () => {
		let answer;
		try {
			answer = await orca.plugin.request(requests.workWatch, project);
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
	const heard = orca.plugin.on(events.workChanged, (payload) => {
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
// src/host/plugin-ui/map/live-model.ts
/**
* `answer` of `work.live` in the shape this editor draws, else null. Orca reloads the editor on
* its own while a worker keeps its code until a restart, so the two may disagree on the shape.
*/
function readLiveWork(answer) {
	if (!isRecord(answer)) return null;
	if (answer.kind === "no-workspace") return answer;
	return answer.kind === "live" && isPart(answer.workers, "workers") && isPart(answer.agents, "agents") ? answer : null;
}
/** `answer` of `sessions.list` in the shape this editor draws, else null, like readLiveWork. */
function readSessions(answer) {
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
* Each single session whose agent Orca lists, at the agent's focus, and until a turn names an item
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
/** A disposition that holds the item for the user: not startable, so not free. */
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
		rideEnd = window.setTimeout(() => world.classList.remove("k-ride"), 320);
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
/** In the text colour, as Orca draws it, so it reads on light and dark. */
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
		stroke: "var(--orca-muted-foreground)",
		"stroke-width": 2
	}), svg$1("circle", {
		cx: 12,
		cy: 12,
		r: 3,
		fill: "var(--orca-muted-foreground)"
	})]
};
/** Orca's names of the agents it starts, as roles and `agents.list` name them. */
const MARKS = {
	claude,
	codex: openai,
	antigravity: gemini,
	agy: gemini
};
/** The mark of `agent`, the neutral one for an agent the map does not know or Orca does not name. */
function markOf$2(agent) {
	return (agent === null || !Object.hasOwn(MARKS, agent) ? void 0 : MARKS[agent]) ?? neutral;
}
/** How many logos the page has drawn: each one's masks and filters get ids of their own. */
let drawn = 0;
/** The logo of `agent` at `size` CSS pixels, named for screen readers and on hover; `agent` is null when Orca does not name its kind. */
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
// src/host/plugin-ui/map/svg.ts
/** The gold of the goal, the map's one colour of its own. */
const GOLD_HI = "#f6d58a";
const GOLD_LO = "#c99a3a";
/** The field pixels over which a pulse's head fades in at its front. */
const PULSE_FRONT = 18;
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
/** The delivery a star carries a mark for, or null for a star without delivery or still `open`. */
function markedDelivery(star) {
	return star.delivery === null || star.delivery === "open" ? null : star.delivery;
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
* right of a star reaching `reach`. The star's tooltip and label name the delivery in words.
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
/** Titles longer than this end in `texts.map.cut`. */
const TITLE_MAX = 34;
const shorten = (text) => text.length > TITLE_MAX ? `${text.slice(0, 33)}${texts.map.cut}` : text;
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
const labelText = (star) => star.guest ? star.id : shorten(star.title);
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
/** Orca's state of a badge's terminal in words, null while Orca does not name one. */
const badgeState = (badge) => badge.state === null ? null : texts.map.agentState[badge.state];
/** The text of a badge, the same on the star and in the node panel: what works there and Orca's state. */
function badgeText(badge) {
	return texts.map.badge.live(badgeWork(badge), badgeState(badge));
}
/** The classes of a badge: at work, with Orca's state. */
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
	const node = pillNode({
		logos: [badge.agent],
		text: badgeText(badge),
		className: `k-agent ${badgeClass(badge)} k-peek`
	}, y);
	const name = badge.agent === null ? texts.unknownAgent : texts.agentName(badge.agent);
	const label = texts.map.badge.label(name, badgeWork(badge), badgeState(badge));
	node.append(svg("title", {}, label));
	return node;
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
/** A star with its parts: hit area, rings, core or outline, label and tooltip. */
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
	const ringText = star.ring === null ? null : texts.map.ring(star.ring.done, star.ring.total);
	const marked = markedDelivery(star);
	const { badge, agents } = look;
	const tip = texts.map.tip(star.id, [
		...marked === null ? [] : [texts.map.deliveries[marked]],
		...star.state === "blocked" ? [texts.map.node.states.blocked] : [],
		...ringText === null ? [] : [ringText],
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
	const label = labelText(star);
	const cut = !star.guest && label !== star.title;
	parts.push(svg("text", {
		class: "k-label",
		y: reach + R.labelGap
	}, ...cut ? [svg("tspan", { class: "k-short" }, label), svg("tspan", { class: "k-full" }, star.title)] : [label]));
	parts.push(...aboveNodes(star, reach, badge, agents), svg("title", {}, tip));
	const node = svg("g", {
		class: classes.join(" "),
		transform: `translate(${p.x},${p.y})`,
		tabindex: -1,
		role: "button",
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
	}), svg("text", {
		class: "k-label",
		y: R.goalLabel
	}, shorten(field.title)), svg("title", {}, field.title));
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
/** How long a star glides to its new place, and its curve: quick to leave, soft to land. */
const GLIDE = {
	ms: 900,
	easing: "cubic-bezier(.3,.8,.2,1)"
};
/**
* Lets every star and the goal that moved from `before` to `after` glide from its old place; a
* new star fades in. The lanes, waves and pulse, drawn at once at their new places, fade in
* behind them. Nothing happens while nothing moved.
*/
function glide(world, before, after) {
	const moved = [...after].filter(([id, p]) => {
		const was = before.get(id);
		return was !== void 0 && Math.hypot(was.x - p.x, was.y - p.y) > .5;
	});
	if (moved.length === 0) return;
	const options = {
		duration: GLIDE.ms,
		easing: GLIDE.easing
	};
	const nodeOf = (id) => world.querySelector(id === "@goal" ? ".k-goal" : `.k-star[data-id="${CSS.escape(id)}"]`);
	for (const [id, p] of moved) {
		const was = before.get(id);
		if (was === void 0) continue;
		nodeOf(id)?.animate([{ transform: `translate(${was.x}px,${was.y}px)` }, { transform: `translate(${p.x}px,${p.y}px)` }], options);
	}
	for (const id of after.keys()) if (!before.has(id)) nodeOf(id)?.animate([{ opacity: 0 }, { opacity: 1 }], options);
	for (const layer of world.querySelectorAll(".k-behind, .k-pulse")) layer.animate([
		{ opacity: 0 },
		{
			opacity: 0,
			offset: .4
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
	const front = Math.min(PULSE_FRONT, length / 2);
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
const MAP_CSS = `
.k-root{height:100%;display:flex;flex-direction:column;min-height:0}
.k-head{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px;padding:var(--t-head-bottom) var(--t-page-side);border-bottom:1px solid var(--orca-border)}
.k-head-notes{display:flex;flex-wrap:wrap;gap:0 8px;min-width:0}
.k-head-notes:has(.k-fail:empty:only-child){display:none}
.k-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;margin-inline-start:auto}
button.k-btn{all:unset;box-sizing:border-box;height:28px;display:flex;align-items:center;padding:0 10px;border-radius:6px;font-size:13px;color:var(--orca-foreground);cursor:pointer;white-space:nowrap}
.k-actions button.k-btn{min-width:0;height:var(--t-head-row);justify-content:center}
.k-refresh{min-height:24px;padding:0 6px;border:1px solid var(--orca-border);border-radius:6px;background:var(--orca-background);color:var(--orca-foreground);font:inherit}
.k-refresh:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
button.k-btn:hover{background:var(--orca-muted)}
button.k-btn:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
button.k-btn:disabled{color:var(--orca-muted-foreground);cursor:default;background:none}
button.k-btn.k-primary{background:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background));font-weight:500}
button.k-btn.k-primary:hover{background:var(--orca-primary);opacity:.9}
.k-field{position:relative;flex:1;min-height:0;overflow:hidden;background:var(--orca-background)}
.k-svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;cursor:grab}
.k-svg:active{cursor:grabbing}
.k-world{transform-origin:0 0}
.k-world.k-ride{transition:transform 320ms cubic-bezier(.2,.7,.25,1)}
.k-title{position:absolute;left:24px;top:12px;display:flex;flex-direction:column;gap:4px;pointer-events:none}
.k-eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:var(--orca-muted-foreground)}
.k-name-big{font-size:24px;font-weight:600;letter-spacing:-.014em;color:var(--orca-foreground)}
.k-caption{font-size:12px;color:var(--orca-muted-foreground);font-variant-numeric:tabular-nums}
.k-lane{fill:none;stroke-linecap:round;pointer-events:none}
.k-lane-open{stroke:var(--orca-muted-foreground);stroke-opacity:.38;stroke-width:1.1;stroke-dasharray:${LANE_DASH}}
.k-star{cursor:pointer;outline:none}
.k-star .k-core{fill:var(--orca-muted-foreground)}
.k-star .k-label{font:500 12px system-ui,sans-serif;text-anchor:middle;fill:var(--orca-muted-foreground);paint-order:stroke;stroke:var(--orca-background);stroke-width:3px;stroke-linejoin:round;pointer-events:none}
.k-star.st-closed .k-core{opacity:.7}
.k-star.st-free .k-core{fill:var(--orca-primary)}
.k-star.st-free .k-halo{fill:var(--orca-primary);opacity:.2}
.k-glow{fill:url(#k-glow);pointer-events:none}
.k-glow-stop{stop-color:var(--orca-primary)}
.k-star.st-free .k-label{fill:var(--orca-foreground);font-weight:600}
.k-star .k-dash{fill:var(--orca-background);stroke:var(--orca-muted-foreground);stroke-opacity:.38;stroke-width:1.1;stroke-dasharray:${STAR_DASH}}
.k-star.st-blocked .k-label{opacity:.7}
.k-star.k-quiet .k-label{opacity:0}
.k-full{display:none}
.k-star:is(:hover,:focus-visible,.k-sel) .k-full{display:inline}
.k-star:is(:hover,:focus-visible,.k-sel) .k-short{display:none}
.k-orbit{fill:none;stroke:var(--orca-border);stroke-width:1;pointer-events:none}
.k-keys{position:absolute;right:24px;bottom:16px;text-align:right;font-size:12px;color:var(--orca-muted-foreground);pointer-events:none;opacity:0;transition:opacity .15s}
.k-field:has(.k-star:focus-visible) .k-keys{opacity:1}
.k-lane.k-near{stroke:var(--orca-primary);stroke-opacity:.95;stroke-width:2}
.k-star.k-near .k-label{opacity:1}
.k-glint{transform-box:fill-box;transform-origin:center}
.k-star:hover .k-label,.k-star:focus-visible .k-label{opacity:1}
.k-star:focus-visible .k-hit{stroke:var(--orca-ring);stroke-width:2}
.k-hit{fill:transparent}
.k-track{fill:none;stroke:var(--orca-foreground);stroke-opacity:.1;stroke-width:${RING_WIDTH}}
.k-ring{fill:none;stroke-width:${RING_WIDTH};stroke:var(--orca-muted-foreground);stroke-linecap:round}
.k-star.st-free .k-ring{stroke:var(--orca-primary)}
.k-star.st-blocked .k-ring{stroke-dasharray:${STAR_DASH};stroke-linecap:butt;stroke-opacity:.38}
.k-star.k-bug .k-core{fill:var(--orca-destructive)}
.k-star.k-bug .k-dash{stroke:var(--orca-destructive)}
.k-star.k-bug .k-halo{fill:var(--orca-destructive)}
.k-star.k-guest{opacity:.6}
.k-mark{pointer-events:none}
.k-mark-disc{fill:var(--orca-background);stroke:currentColor;stroke-width:1.2}
.k-mark-icon{fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.k-mark.dl-built{color:var(--orca-muted-foreground)}
.k-mark.dl-verified,.k-mark.dl-accepted{color:var(--orca-primary)}
.k-mark.dl-unmet{color:var(--orca-destructive)}
.k-star.k-guest .k-label{font:400 10px ui-monospace,monospace;fill:var(--orca-muted-foreground)}
.k-goal .k-core{fill:url(#k-gold)}
.k-goal .k-halo{fill:${GOLD_LO};opacity:.16}
.k-goal .k-flag{fill:none;stroke:var(--orca-background);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.k-goal .k-label{font:600 14px system-ui,sans-serif;fill:var(--orca-foreground)}
.k-goal{cursor:default}
button.k-switch{gap:6px}
.k-sw{position:relative;width:26px;height:14px;border-radius:7px;background:var(--orca-border);flex:none}
.k-sw::after{content:'';position:absolute;top:2px;left:2px;width:10px;height:10px;border-radius:50%;background:var(--orca-background);transition:left .12s}
button.k-switch[aria-checked="true"] .k-sw{background:var(--orca-primary)}
button.k-switch[aria-checked="true"] .k-sw::after{left:14px}
.k-fail{font-size:12px;color:var(--orca-destructive);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-pulse{pointer-events:none}
.k-pulse-glow,.k-pulse-core{fill:none;stroke:var(--orca-primary)}
.k-pulse-glow{stroke-linecap:round}
.k-pulse-core{stroke-linecap:round;stroke-dasharray:${LANE_DASH}}
.k-pulse-ring .k-pulse-core{stroke-linecap:butt;stroke-dasharray:${STAR_DASH}}
.k-horizontal .k-pulse-run{animation-name:k-run-right}
.k-wave{pointer-events:none;fill:none;stroke:var(--orca-primary);stroke-width:1.5;opacity:0;transform-box:fill-box;transform-origin:center}
.k-wave.k-bug{stroke:var(--orca-destructive)}
.k-wave.k-gold{stroke:${GOLD_LO}}
@keyframes k-wave{0%{transform:scale(1);opacity:.6}45%,100%{transform:scale(2.2);opacity:0}}
.k-root.k-paused .k-anim{animation-play-state:paused}
.k-root.k-still .k-anim{animation:none}
.k-still .k-pulse,.k-still .k-wave{display:none}
@media (prefers-reduced-motion:reduce){.k-root .k-anim{animation:none}.k-pulse,.k-wave{display:none}}
button.k-btn[aria-expanded="true"]{background:var(--orca-muted)}
.k-icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
button.k-btn.k-icon-btn{width:28px;padding:0;justify-content:center}
button.k-act .k-icon{width:14px;height:14px;margin-right:6px}
.k-tune{position:absolute;right:16px;top:16px;box-sizing:border-box;width:300px;max-width:calc(100% - 32px);padding:16px;display:flex;flex-direction:column;gap:12px;border:1px solid var(--orca-border);border-radius:12px;background:var(--orca-card);color:var(--orca-foreground);z-index:1}
.k-field:has(.k-node) .k-tune{right:352px}
.k-tune-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.k-tune label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--orca-muted-foreground)}
.k-tune-input{display:flex;align-items:center;gap:6px;height:28px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background)}
.k-tune-input:focus-within{outline:2px solid var(--orca-ring);outline-offset:1px}
.k-tune-input:has(input[aria-invalid="true"]){border-color:var(--orca-destructive)}
.k-tune input{all:unset;min-width:0;flex:1;font:12px ui-monospace,monospace;color:var(--orca-foreground)}
.k-tune input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.k-tune-unit{font:12px ui-monospace,monospace;color:var(--orca-muted-foreground)}
.k-tune-hint{font-size:11px;min-height:14px;color:var(--orca-destructive)}
.k-tune-actions{display:flex;justify-content:space-between}
.k-dim{opacity:.25}
.k-star.k-sel .k-hit{stroke:var(--orca-primary);stroke-width:2}
.k-star.k-sel .k-label{opacity:1}
.k-node{position:absolute;right:16px;top:16px;box-sizing:border-box;width:320px;max-width:calc(100% - 32px);max-height:calc(100% - 32px);overflow:auto;padding:16px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--orca-border);border-radius:12px;background:var(--orca-card);color:var(--orca-foreground)}
.k-node-title{font-size:16px;font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.k-mono{font:12px ui-monospace,monospace;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.k-node-state{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--orca-muted-foreground);font-variant-numeric:tabular-nums}
.k-badge{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:999px;background:var(--orca-muted);color:var(--orca-foreground);font-weight:500}
.k-badge::before{content:'';box-sizing:border-box;width:8px;height:8px;border-radius:50%;background:var(--orca-muted-foreground)}
.k-badge.st-free::before{background:var(--orca-primary)}
.k-badge.dl-unmet::before{background:var(--orca-destructive)}
.k-badge:is(.dl-verified,.dl-accepted)::before{background:var(--orca-primary)}
.k-badge.st-blocked::before{background:transparent;border:1.5px dashed var(--orca-muted-foreground)}
.k-node-rel{font-size:13px;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.k-node-actions{display:flex;gap:8px;flex-wrap:wrap}
button.k-act{all:unset;box-sizing:border-box;height:26px;display:flex;align-items:center;padding:0 10px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);font-size:12px;color:var(--orca-foreground);cursor:pointer;white-space:nowrap}
button.k-act[hidden]{display:none}
button.k-act:hover{background:var(--orca-muted)}
button.k-act:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
button.k-act.k-primary{background:var(--orca-primary);border-color:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background));font-weight:500}
button.k-act:disabled{opacity:.55;cursor:default}
button.k-act.k-primary:disabled:hover{background:var(--orca-primary)}
button.k-act.k-ghost{background:transparent;border-color:transparent}
button.k-act.k-ghost:hover{background:var(--orca-muted)}
.k-node-fail{font-size:13px;line-height:1.45;color:var(--orca-foreground);display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:10px;border:1px solid var(--orca-destructive);overflow-wrap:anywhere;white-space:pre-wrap}
.k-node-fail strong{color:var(--orca-destructive)}
.k-agent{font:600 11px system-ui,sans-serif;pointer-events:none}
.k-agent .k-pill{fill:var(--orca-card,var(--orca-background));stroke:var(--orca-border);stroke-width:1}
.k-agent-text{fill:var(--orca-foreground)}
.k-agent,.k-review-sign{transform:scale(var(--k-lift,1));transform-origin:0 0}
.k-agent.k-running .k-pill{stroke:var(--orca-primary)}
.k-agent.k-waiting .k-pill,.k-agent.k-blocked .k-pill{stroke:var(--orca-warning,var(--orca-primary));stroke-width:1.5}
.k-agent.k-peek{pointer-events:auto;cursor:pointer}
.k-agent.k-peek:hover .k-pill{fill:var(--orca-muted)}
.k-agent-ring{fill:none;stroke:var(--orca-primary);stroke-width:1.5}
.k-review-sign{font:600 11px system-ui,sans-serif;text-anchor:middle;fill:var(--orca-warning,var(--orca-primary));paint-order:stroke;stroke:var(--orca-background);stroke-width:4px;stroke-linejoin:round;pointer-events:none}
button.k-btn.k-reviews{color:var(--orca-warning,var(--orca-primary));font-weight:600}
.k-badge.k-review{color:var(--orca-warning,var(--orca-primary));font-weight:600}
.k-badge.k-review::before{display:none}
.k-badge.k-running::before{background:var(--orca-primary)}
.k-badge .agent-logo{margin-left:-2px}
.k-agents{position:absolute;left:16px;bottom:16px;box-sizing:border-box;max-width:min(320px,calc(100% - 32px));max-height:calc(100% - 120px);display:flex;flex-direction:column;border:1px solid var(--orca-border);border-radius:10px;background:var(--orca-card);color:var(--orca-foreground)}
button.k-btn.k-agents-toggle{height:32px;gap:6px;font-size:12px;font-weight:600;color:var(--orca-muted-foreground)}
.k-twisty{width:10px;display:inline-block}
.k-agents-list{list-style:none;margin:0;padding:0 4px 6px;overflow:auto;display:flex;flex-direction:column;gap:2px}
.k-agents-entry{all:unset;box-sizing:border-box;min-height:28px;width:100%;display:flex;align-items:center;gap:8px;padding:2px 8px;border-radius:6px;font-size:13px}
button.k-agents-entry{cursor:pointer}
button.k-agents-entry:hover{background:var(--orca-muted)}
button.k-agents-entry:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.k-agents-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-agents-state{flex:none;font-size:12px;color:var(--orca-muted-foreground)}
.k-agents-state.k-waiting,.k-agents-state.k-blocked{color:var(--orca-warning,var(--orca-primary));font-weight:600}
.k-agents-state.k-working{color:var(--orca-primary)}
.k-agents-note{padding:4px 8px 6px;font-size:12px;line-height:1.5;color:var(--orca-muted-foreground);max-width:260px}
.k-agents-fail{color:var(--orca-destructive);overflow-wrap:anywhere}
.k-peek-box{position:absolute;left:16px;right:16px;bottom:16px;box-sizing:border-box;max-width:760px;height:min(60%,460px);padding:12px 14px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--orca-border);border-radius:12px;background:var(--orca-card);color:var(--orca-foreground);z-index:2}
.k-peek-head{display:flex;align-items:center;gap:8px;min-width:0}
.k-peek-title{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-peek-lines{flex:1;min-height:0;margin:0;padding:8px 10px;overflow:auto;border-radius:8px;background:var(--orca-background);border:1px solid var(--orca-border);font:12px/1.45 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;scrollbar-color:var(--orca-border) transparent}
.k-peek-lines:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.k-peek-lines.k-peek-note{font-family:system-ui,sans-serif;font-size:13px;color:var(--orca-muted-foreground);white-space:normal}
.k-peek-lines.k-peek-fail{color:var(--orca-destructive)}
.k-error{margin:24px 28px;padding:14px 16px;border-radius:10px;border:1px solid var(--orca-destructive);color:var(--orca-destructive);font-size:14px;line-height:1.5;display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere;white-space:pre-wrap}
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
.k-wave{animation:k-wave ${period}s ${steps(.45)} infinite}
.k-glint{animation:k-glint ${period}s infinite}
@keyframes k-glint{0%{transform:scale(1);fill:var(--orca-muted-foreground);animation-timing-function:${steps(.06)}}6%{transform:scale(1.8);fill:var(--orca-primary);animation-timing-function:${steps(.3)}}36%,100%{transform:scale(1);fill:var(--orca-muted-foreground)}}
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
/** Keeps `settings` for the project in Orca's storage; `fail` says when it did not land. */
function saveMapControls(to) {
	const saved = (reason) => {
		to.fail.textContent = reason === null ? "" : texts.map.saveFailed(reason);
		to.fail.title = to.fail.textContent;
	};
	frame.plugin.request(requests.mapSaveSettings, {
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
/** One agent: a button that opens the peek, or a plain line when Orca names no terminal. */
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
	/** Lights the lanes of `id` and shows the labels of the stars at their other ends; null darkens them. */
	function light(id) {
		if (id === lit) return;
		lit = id;
		for (const node of world.querySelectorAll(".k-near")) node.classList.remove("k-near");
		if (id === null) return;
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
// src/host/plugin-ui/sight.ts
/**
* Resolves once the editor is on screen: Orca keeps the editors of other projects mounted but
* hidden, and a hidden frame gets no animation frame.
*/
function seen() {
	return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
// src/host/plugin-ui/map/live.ts
/** How long the map rests after an answer; agents report their states far more often. */
const LIVE_REST_MS = 2e3;
/** Brings the terminal to the front in Orca; why it did not, or null when it did. */
async function focusTerminal(terminal) {
	let answer;
	try {
		answer = await frame.plugin.request(requests.terminalFocus, { terminal });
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
			return read(await frame.plugin.request(method, project)) ?? {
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
		[current, sessions] = await Promise.all([ask(requests.workLive, readLiveWork), ask(startRequests.sessionsList, readSessions)]);
		if (!stopped) changed();
	}, LIVE_REST_MS, seen);
	const heard = () => reloads.ask();
	/** The worker tells every editor about every project. */
	const heardOfProject = (payload) => {
		if (payload.project === project.project) heard();
	};
	const subscriptions = [
		frame.on("agent.status.changed", heard),
		frame.plugin.on(events.focusChanged, heard),
		frame.plugin.on(sessionsChanged, heardOfProject),
		frame.plugin.on(events.workChanged, heardOfProject)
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
		return [line, el("div", "k-node-actions", peek, show)];
	}
	async function openFile(item) {
		const mine = ++acting;
		let cause;
		try {
			cause = causeOf$2(await frame.plugin.request(requests.itemOpen, {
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
	/** "Start" of an open or built item, which opens the dialog "Start". */
	function starters(item) {
		const built = item.delivery === "built";
		if (!isOpen(item) && !built) return [];
		const { id, title } = item;
		const t = texts.start;
		const node = button("k-act k-primary", () => host.start({
			id,
			title,
			built
		}, node), icon("play"), t.open);
		node.title = t.openHint;
		node.dataset.start = id;
		return [node];
	}
	function actions({ item }) {
		const open = button("k-act", () => void openFile(item), texts.map.node.open);
		open.title = texts.map.node.openHint;
		return [el("div", "k-node-actions", ...starters(item), open, button("k-act k-ghost", host.close, texts.map.node.close))];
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
/** Why Orca did not open the file, or null when it did. */
function causeOf$2(answer) {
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
	box.setAttribute("role", "dialog");
	body.tabIndex = 0;
	body.setAttribute("aria-label", p.lines);
	box.append(parts.head, body, el("div", "k-node-actions", parts.toTerminal, button("k-act k-ghost", () => close$2(parts), p.close)));
	new IntersectionObserver((entries) => {
		parts.inSight = entries.some((entry) => entry.isIntersecting);
		schedule(parts, 0);
	}).observe(host.frame);
	document.addEventListener("visibilitychange", () => schedule(parts, 0));
	box.addEventListener("keydown", (event) => {
		if (event.key !== "Escape") return;
		event.stopPropagation();
		close$2(parts);
	});
	return {
		open: (target, restore) => openOn(parts, target, restore),
		close: () => close$2(parts)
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
	parts.toTerminal.hidden = false;
	show$1(parts, { kind: "loading" });
	if (parts.box.parentNode !== parts.host.frame) parts.host.frame.append(parts.box);
	parts.body.focus({ preventScroll: true });
	schedule(parts, 0);
}
function close$2(parts) {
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
		answer = await frame.plugin.request(requests.terminalPeek, {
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
	show$1(parts, answer);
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
	show$1(parts, {
		kind: "error",
		cause: failure
	});
}
function show$1(parts, shown) {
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
		svg("g", {}, goalNode(f, at(GOAL), horizontal, pulse, lit.dimmed(GOAL)), ...stars(lit)),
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
	const redrawWork = redrawOnChange(() => draw$2(view));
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
			redraw: () => draw$2(view)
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
	const { shown, workersFailure } = agentsShown(view);
	view.agentsList.show(shown, workersFailure);
	if (view.field !== null && liveSignature(view, view.field) !== view.drawnLive) draw$2(view);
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
	draw$2(view);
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
	draw$2(view);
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
	draw$2(view);
	const p = id === null ? void 0 : view.points.get(id);
	if (p !== void 0) view.camera.follow(p, view.nodePanel.covers());
}
/** What "Compose run" does on the level shown: the dialog with its stories; null off a cut feature. */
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
function draw$2(view) {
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
// src/host/plugin-ui/setting-fault.ts
function settingFaultText(fault, texts) {
	const t = texts.requirements.settingFault;
	switch (fault.fault) {
		case "prompt-empty": return t.promptEmpty(fault.setting);
		case "prompt-without-text": return t.promptWithoutText(fault.setting);
		case "not-text": return t.notText(fault.setting);
		case "unknown-agent": return t.unknownAgent(fault.value, fault.known);
		case "effort-without-model": return t.effortWithoutModel(fault.effort, fault.model);
	}
}
// src/host/plugin-ui/settings/operator.ts
const s$1 = texts.settings;
const LAUNCH_TIMEOUT_MS = 12e4;
/** Starts an operator skill and returns the reason if it could not start. */
async function launchOperator(project, target) {
	try {
		return launchFailure(await frame.plugin.request(projectSettingsRequests.launch, {
			...project,
			target
		}, { timeoutMs: LAUNCH_TIMEOUT_MS }));
	} catch (error) {
		return `${messageOf(error)} ${s$1.launchNext}`;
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
		failure.replaceChildren(el("strong", "", s$1.launchFailed), el("span", "", cause));
		failure.hidden = false;
	}
	async function launch(target) {
		if (starting) return;
		setStarting(true);
		feedback.hidden = false;
		failure.hidden = true;
		status.textContent = s$1.starting;
		try {
			const cause = await launchOperator(project, target);
			if (cause === null) status.textContent = s$1.started;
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
		const control = button("a-btn sm", () => void launch(target), text);
		control.dataset.operator = "";
		control.disabled = starting;
		control.setAttribute("aria-label", label);
		if (label !== text) control.title = label;
		return control;
	}
	return {
		action,
		feedback
	};
}
function launchFailure(answer) {
	switch (answer.kind) {
		case "launched": return null;
		case "error": return `${answer.cause} ${s$1.launchNext}`;
		case "setting": return settingFaultText(answer.fault, texts);
		case "stage-unavailable": return s$1.stageUnavailable(answer.stage);
		case "type-yourself": return s$1.typeYourself(answer.command);
		case "no-workspace": {
			const { cause, next } = workspaceMessage(answer.problem);
			return `${cause} ${next}`;
		}
	}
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
.sd-combo-toggle{all:unset;box-sizing:border-box;position:absolute;right:1px;top:1px;bottom:1px;width:28px;display:flex;align-items:center;justify-content:center;border-radius:0 5px 5px 0;color:var(--orca-muted-foreground);cursor:pointer;font-size:11px}
.sd-combo-toggle:hover{color:var(--orca-foreground)}
.sd-combo-toggle:disabled{opacity:.5;cursor:not-allowed}
.sd-combo-list{position:fixed;z-index:70;box-sizing:border-box;margin:0;padding:4px;list-style:none;max-height:220px;overflow-y:auto;border:1px solid var(--orca-border);border-radius:8px;background:var(--orca-popover,var(--orca-card));color:var(--orca-foreground);box-shadow:0 6px 20px color-mix(in srgb,var(--orca-foreground) 18%,transparent);font-size:13px}
.sd-combo-list[hidden]{display:none}
.sd-combo-option{min-height:26px;display:flex;align-items:center;padding:0 8px;border-radius:5px;cursor:pointer;overflow-wrap:anywhere}
.sd-combo-option:hover,.sd-combo-option.sd-combo-active{background:var(--orca-muted)}
.sd-combo-option[aria-selected=true]{font-weight:600}
`;
/**
* A labeled text field with a list of suggestions, free text allowed. The arrow button and
* ArrowDown show every suggestion; typing narrows them. A native datalist would show only the
* suggestions matching the field's value, and Orca's webview places its popup off the field.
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
	input.addEventListener("input", () => suggestions.show(matching(spec.options, input.value)));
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
/** Model and effort of a step for one run; `commit` gets both after a change of either. */
function setupFields(row, commit) {
	const s = texts.start;
	const setup = (change) => commit({
		model: row.model,
		effort: row.effort,
		...change
	});
	return el("div", "sd-fields sd-step-fields", combo({
		label: s.modelLabel,
		value: row.model,
		options: row.models,
		placeholder: s.agentDefault,
		key: `model:${row.id}`,
		commit: (model) => setup({ model })
	}), combo({
		label: s.effortLabel,
		value: row.efforts === null ? "" : row.effort,
		options: row.efforts ?? [],
		placeholder: s.agentDefault,
		key: `effort:${row.id}`,
		closed: row.efforts === null ? s.noEffort(texts.agentName(row.agent)) : null,
		commit: (effort) => setup({ effort })
	}));
}
// src/host/plugin-ui/step-setups.ts
/** The row of `step`: what the user typed stands over the step's own model and effort. */
function setupRow$1(step, offers, typed) {
	const offer = offers.find((candidate) => candidate.agent === step.agent);
	return {
		id: step.id,
		kind: step.kind,
		agent: step.agent,
		model: typed?.model ?? step.model ?? "",
		effort: typed?.effort ?? step.effort ?? "",
		models: offer?.models ?? [],
		efforts: offer === void 0 ? [] : offer.efforts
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
/** The model and effort of each row that differ from its step's own, by step id. */
function changedSetups(own, rows) {
	return Object.fromEntries(rows.flatMap((row) => {
		const step = own.find((candidate) => candidate.id === row.id);
		if (step === void 0) throw new Error(`step-setups: row ${row.id} has no step among ${own.map((s) => s.id).join(", ")}; a bug in the dialog, report it`);
		const setup = {
			model: fieldValue(row.model),
			effort: fieldValue(row.effort)
		};
		return step.model === setup.model && step.effort === setup.effort ? [] : [[row.id, setup]];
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
	return offers.find((offer) => offer.agent === agent) ?? null;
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
.p-role-name{display:flex;align-items:center;gap:6px;min-height:30px;font-size:13px;font-weight:600}
.p-role-source{grid-column:1/-1;margin-top:-4px}
.p-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.sd-field input:disabled{opacity:.5;cursor:not-allowed}
@media (max-width:599px){.p-role{grid-template-columns:minmax(0,1fr)}}
`;
/** Mounts the page "Pipelines" into `root`. */
function mountPipelines(root, project) {
	const s = texts.pipelines;
	const operator = operatorActions(root, project);
	const content = el("div", "a-content");
	root.replaceChildren(el("div", "a-page", el("div", "a-head", el("span", "a-name", s.title), operator.action("create-pipeline", "+", texts.settings.createPipeline)), operator.feedback, content));
	let loaded = null;
	let chosen = null;
	/** The setups the user changed, by pipeline, until saved or discarded. */
	const drafts = /* @__PURE__ */ new Map();
	let saving = false;
	let note = null;
	async function reload() {
		if (loaded === null) content.replaceChildren(loadingNote(s.loading));
		let answer;
		try {
			answer = await frame.plugin.request(pipelineRequests.pipelinesSetups, project);
		} catch (error) {
			content.replaceChildren(failureNote$1(s.errorTitle, messageOf(error)));
			return;
		}
		if (answer.kind === "error") {
			content.replaceChildren(failureNote$1(s.errorTitle, answer.cause));
			return;
		}
		if (answer.kind === "no-workspace") {
			const { cause, next } = workspaceMessage(answer.problem);
			content.replaceChildren(failureNote$1(s.errorTitle, `${cause} ${next}`));
			return;
		}
		loaded = answer;
		if (!answer.pipelines.some((pipeline) => pipeline.name === chosen)) chosen = answer.pipelines[0]?.name ?? null;
		draw();
	}
	function draw() {
		if (loaded === null) return;
		const pipeline = loaded.pipelines.find((p) => p.name === chosen);
		if (pipeline === void 0) throw new Error("pipelines page: pipelines.setups answered no pipeline, though a project without one answers an error; a bug in src/host/plugin-worker/pipelines-handlers.ts, report it");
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
		const draft = drafts.get(pipeline.name) ?? saved;
		const offers = agents.kind === "agents" ? agents.agents : [];
		const change = (next) => {
			if (JSON.stringify(next) === JSON.stringify(saved)) drafts.delete(pipeline.name);
			else drafts.set(pipeline.name, next);
			note = null;
			draw();
		};
		const coordinator = setupRow(texts.pipelines.coordinator, [], draft.coordinator, offers, defaultAgent, (setup) => change({
			...draft,
			coordinator: setup
		}));
		const steps = pipeline.steps.map((step, index) => setupRow(step.kind === "fix" ? s.fixStep(step.id) : step.id, stepSource(step), draft.steps[index] ?? step, offers, defaultAgent, (setup) => change({
			...draft,
			steps: draft.steps.map((old, at) => at === index ? setup : old)
		})));
		return [
			el("span", "a-hint", s.pipelineFile(pipeline.pipelineFile)),
			...agentsFault(agents),
			el("div", "p-roles", coordinator, ...steps),
			foot(pipeline, draft)
		];
	}
	function foot(pipeline, draft) {
		const changed = drafts.has(pipeline.name);
		const loose = effortWithoutModel(pipeline, draft);
		const save = button("a-btn", () => void saveSetups(pipeline, draft), saving ? s.saving : s.save);
		save.disabled = saving || !changed || loose !== null;
		const reset = button("a-btn secondary", () => {
			drafts.delete(pipeline.name);
			note = null;
			draw();
		}, s.reset);
		reset.disabled = saving || !changed;
		const parts = [save, reset];
		if (loose !== null) parts.push(el("span", "sd-why", s.effortWithoutModel(loose === "coordinator" ? s.coordinator : loose.step)));
		if (note?.kind === "saved") {
			const done = el("span", "a-hint", s.saved(note.files));
			done.setAttribute("role", "status");
			parts.push(done);
		}
		const failed = note?.kind === "failed" ? [failureNote$1(s.saveFailed, note.cause)] : [];
		return el("div", "sd-section", el("div", "p-foot", ...parts), ...failed);
	}
	async function saveSetups(pipeline, draft) {
		saving = true;
		note = null;
		draw();
		let answer;
		try {
			answer = await frame.plugin.request(pipelineRequests.pipelinesSave, {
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
			drafts.delete(pipeline.name);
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
		draw();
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
function setupRow(name, source, setup, offers, defaultAgent, change) {
	const s = texts.pipelines;
	const offer = offerOf(offers, setup, defaultAgent);
	const shownAgent = setup.agent ?? defaultAgent;
	const open = effortOpen(offer);
	return el("div", "p-role", el("span", "p-role-name", agentLogo(shownAgent), el("span", "", name)), agentSelect(setup, offers, defaultAgent, (agent) => change(withAgent(agent))), combo({
		label: s.modelLabel,
		value: setup.model ?? "",
		options: offer?.models ?? [],
		placeholder: s.agentDefault,
		commit: (value) => change({
			...setup,
			model: fieldValue(value)
		})
	}), combo({
		label: s.effortLabel,
		value: open ? setup.effort ?? "" : "",
		options: offer?.efforts ?? [],
		placeholder: s.agentDefault,
		closed: open ? null : s.noEffort(texts.agentName(shownAgent)),
		commit: (value) => change({
			...setup,
			effort: fieldValue(value)
		})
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
.r-head{min-height:var(--t-head-row);display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--orca-border)}
.r-tabs{display:flex;gap:2px}
.r-tab{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;min-height:28px;padding:0 8px;border-radius:6px;color:var(--orca-muted-foreground);cursor:pointer}
.r-tab.on{color:var(--orca-foreground);background:var(--orca-muted);font-weight:600}
.r-tab:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.r-count,.r-n{font-variant-numeric:tabular-nums;font-size:12px;font-weight:400;color:var(--orca-muted-foreground)}
.r-chips{display:flex;flex-wrap:wrap;gap:6px}
.r-chip{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:6px;min-height:24px;padding:0 10px;border:1px solid var(--orca-border);border-radius:999px;cursor:pointer}
.r-chip:hover{background:var(--orca-muted)}
.r-chip:focus-visible,.r-signal:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.r-chip[aria-pressed="true"]{background:var(--orca-foreground);border-color:var(--orca-foreground);color:var(--orca-background)}
.r-chip[aria-pressed="true"] .r-n{color:inherit}
.r-head-end{margin-left:auto;display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:10px}
.r-signal{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:5px;min-width:24px;min-height:24px;padding:0 8px;border-radius:6px;font-variant-numeric:tabular-nums;color:var(--orca-muted-foreground);cursor:pointer}
.r-signal:hover,.r-signal[aria-expanded="true"]{background:var(--orca-muted)}
.r-signal::before{content:"";width:10px;height:9px;background:currentColor;clip-path:polygon(50% 0,100% 100%,0 100%);opacity:.7}
.r-signal.error{color:var(--orca-destructive);font-weight:600}
.r-signal.error::before{opacity:1}
.r-findings{display:flex;flex-direction:column;gap:12px;padding:12px 14px;border:1px solid var(--orca-border);border-radius:10px;background:var(--orca-card)}
.r-findings.danger{border-color:var(--orca-destructive)}
.r-finding{display:flex;flex-direction:column;gap:8px}
.r-finding-title{font-weight:600}
.r-finding-title.danger{color:var(--orca-destructive)}
.r-finding-lines{max-height:160px;overflow-y:auto;display:flex;flex-direction:column;gap:2px}
.r-finding-line{all:unset;box-sizing:border-box;min-height:24px;padding:3px 6px;border-radius:6px;font-family:ui-monospace,monospace;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;cursor:pointer}
.r-finding-line:hover{background:var(--orca-muted)}
.r-finding-line:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.r-finding-foot{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
.r-hint{font-size:12px;font-weight:400;color:var(--orca-muted-foreground)}
.r-error{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:8px;border:1px solid var(--orca-destructive);color:var(--orca-destructive);overflow-wrap:anywhere;white-space:pre-wrap}
.r-error[hidden]{display:none}
.r-card{flex:none;border:1px solid var(--orca-border);border-radius:10px;background:var(--orca-card);overflow:hidden}
.r-empty{padding:28px 14px;text-align:center;font-size:14px;color:var(--orca-muted-foreground)}
.r-row{position:relative;display:flex;align-items:center;gap:8px;min-height:32px;box-sizing:border-box;padding:0 14px 0 4px;border-left:3px solid transparent;cursor:pointer}
.r-row:hover{background:var(--orca-muted)}
.r-row:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.r-cell{display:contents}
.r-row:not(:hover):not(:focus-within) .r-quiet{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.r-title{flex:0 1 auto;min-width:0;max-width:880px;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-open{all:unset;box-sizing:border-box;flex:0 1 auto;min-width:24px;min-height:24px;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.r-open:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.r-row.depth-0 .r-title{font-weight:600}
.r-row.done .r-title{color:var(--orca-muted-foreground)}
.r-grow{flex:1 1 0;min-width:8px}
.r-quiet{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:4px 8px;flex:none;max-width:calc(100% - 12em);padding:2px 0}
.r-id{font-size:12px;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.r-mark{flex:none;font-size:12px;color:var(--orca-muted-foreground);white-space:nowrap}
.r-mark.accent{color:var(--orca-primary);font-weight:600}
.r-mark.danger{color:var(--orca-destructive);font-weight:600}
.r-row:hover .r-mark,.r-row:focus-within .r-mark{display:none}
.r-icon{width:16px;height:16px;flex:none;display:flex;color:var(--orca-muted-foreground)}
.r-icon svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.r-icon-bug{color:var(--orca-destructive)}
.r-sign{width:14px;height:14px;flex:none;display:flex;align-items:center;justify-content:center;color:var(--orca-muted-foreground)}
.r-sign::before{content:"";box-sizing:border-box;width:10px;height:10px;border-radius:999px;border:1.5px solid currentColor}
.r-sign.s-doing::before{background:linear-gradient(90deg,currentColor 50%,transparent 50%)}
.r-sign.s-done::before{background:currentColor;opacity:.45}
.r-sign.s-blocked::before{border-style:dotted;border-width:2px}
.r-sign.s-raw::before{border-radius:1px;transform:rotate(45deg);width:8px;height:8px}
.r-sign.s-wontfix::before{opacity:.4}
.r-sign.next{color:var(--orca-primary)}
.r-sign.next::before{background:currentColor;opacity:1}
.r-twisty{all:unset;box-sizing:border-box;width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--orca-muted-foreground);border-radius:4px}
button.r-twisty{cursor:pointer}
button.r-twisty:hover{color:var(--orca-foreground);background:var(--orca-background)}
.r-fin{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;min-height:24px;font-size:12px;padding:0 8px;border-radius:999px;color:var(--orca-muted-foreground);cursor:pointer;white-space:nowrap}
.r-fin:hover,.r-fin[aria-pressed=true]{background:var(--orca-muted);color:var(--orca-foreground)}
.r-fin:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.r-fin-root{padding:6px 10px 10px}
.r-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:28px;padding:0 12px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;cursor:pointer;white-space:nowrap}
.r-btn:not(:disabled):not(.primary):not(.danger):hover{background:var(--orca-muted)}
.r-btn:disabled{cursor:default;opacity:.7}
.r-btn.primary{background:var(--orca-primary);border-color:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background));font-weight:500}
.r-btn.danger{background:var(--orca-destructive);border-color:var(--orca-destructive);color:var(--orca-destructive-foreground,var(--orca-background));font-weight:500}
.r-btn.ghost{background:transparent;border-color:transparent}
.r-btn.small{min-height:24px;padding:0 10px;font-size:12px}
.r-spin{width:12px;height:12px;flex:none;box-sizing:border-box;border-radius:999px;border:2px solid currentColor;border-right-color:transparent;animation:r-spin .8s linear infinite}
@keyframes r-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.r-spin{animation:none}}
.r-input{box-sizing:border-box;width:100%;min-height:28px;padding:4px 10px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-weight:400}
.r-input.r-mono{font-family:ui-monospace,monospace}
.r-input:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-1px}
.r-head .r-search{flex:0 1 300px;min-width:150px;width:auto}
textarea.r-input{resize:vertical;min-height:72px}
.r-dialog{box-sizing:border-box;width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 32px);padding:0;border:1px solid var(--orca-border);border-radius:12px;background:var(--orca-card);color:var(--orca-foreground)}
.r-dialog::backdrop{background:color-mix(in srgb,var(--orca-background) 70%,transparent)}
.r-dialog form{display:flex;flex-direction:column;margin:0}
.r-dialog-head{padding:18px 20px 0;display:flex;flex-direction:column;gap:7px}
.r-dialog-head h2{margin:0;font-size:17px;font-weight:600}
.r-dialog-body{padding:16px 20px;display:flex;flex-direction:column;gap:14px}
.r-dialog-foot{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;padding:12px 20px;border-top:1px solid var(--orca-border);background:var(--orca-muted)}
.r-form2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px}
.r-field{display:flex;flex-direction:column;gap:6px;font-weight:500}
.r-goes{display:flex;flex-direction:column;gap:6px}
.r-files{display:flex;flex-direction:column;max-height:240px;overflow-y:auto;border:1px solid var(--orca-border);border-radius:8px;background:var(--orca-background)}
.r-file{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding:6px 10px;border-bottom:1px solid var(--orca-border)}
.r-file:last-child{border-bottom:0}
.r-file-title{overflow-wrap:anywhere}
.r-tag{font-size:12px;padding:2px 8px;border-radius:999px;background:var(--orca-muted)}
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
const t = () => texts.requirements;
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
	return [rowButton(`move:${entry.id}`, t().move, t().moveHint, () => actions.move(entry.id)), rowButton(`remove:${entry.id}`, t().remove, t().removeHint, () => actions.remove(entry))];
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
	const row = t().row;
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
	const row = t().row;
	const label = shown ? row.hideFinished(count) : row.showFinished(count);
	const node = keyed(button("r-fin", toggle, text), `finished:${key}`);
	node.setAttribute("aria-pressed", String(shown));
	node.setAttribute("aria-label", label);
	return inRow(node, label);
}
/**
* The sign ▸/▾ of a node, for the pointer; the keys fold through the row. A leaf keeps its room
* empty. Without `fold`, under a search or chip, the sign only shows.
*/
function twisty(row, fold) {
	if (row.expanded === null) return el("span", "r-twisty");
	const glyph = row.expanded ? "▾" : "▸";
	if (fold === null) {
		const node = el("span", "r-twisty", glyph);
		node.setAttribute("aria-hidden", "true");
		return node;
	}
	const open = row.expanded;
	const node = button("r-twisty", () => fold.expand(row.id, !open), glyph);
	node.tabIndex = -1;
	node.setAttribute("aria-hidden", "true");
	return inRow(node, open ? t().row.collapse : t().row.expand);
}
/** One line of the tree in one grid cell; tree.ts makes it a row of the treegrid. */
function treeRow(row, actions, fold) {
	const words = t().row;
	const state = words.state[row.state];
	const glyph = sign$1(row.state, row.next ? words.next(state) : state);
	if (row.next) glyph.classList.add("next");
	const finished = row.finished === null || fold === null ? [] : [finishedButton(row.id, row.finished, words.finished(row.finished.count), () => fold.finished(row.id))];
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
	const node = rowButton(`done:${id}`, t().markDone, t().markDoneHint, () => actions.finish(id));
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
	const label = t().row.state[row.done ? "done" : "todo"];
	const title = keyed(button("r-title r-open", () => actions.open(row.id), row.title), `row:${row.id}`);
	const node = el("div", `r-row${row.done ? " done" : ""}`, el("span", "r-twisty"), sign$1(row.done ? "done" : "todo", label), inRow(title, t().row.openHint), el("span", "r-grow"), el("span", "r-quiet", el("span", "r-id", row.id), ...startButtons(row, actions), ...row.finishable ? [doneButton(row.id, actions)] : [], ...entryButtons(row, actions)), ...markNode(row.mark));
	node.title = t().row.openHint;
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
		case "query": return {
			...page,
			filter: {
				...page.filter,
				query: event.query
			}
		};
		case "chip": return {
			...page,
			filter: {
				...page.filter,
				chip: page.filter.chip === event.chip ? null : event.chip
			}
		};
		case "findings": return {
			...page,
			findingsOpen: !page.findingsOpen
		};
		case "expand": return folded(page, expand(page.fold, event.id, event.open));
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
			rows: treeRows(tree, page.fold, page.filter),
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
const isUnit$1 = (item) => item.type === "story" || item.type === "bug";
function treeOf({ items: all, frontier }) {
	const items = all.filter((item) => TREE_TYPES.includes(item.type));
	const ids = new Set(items.map((item) => item.id));
	const children = Map.groupBy(items, ({ parent }) => parent !== null && ids.has(parent) ? parent : null);
	const childrenOf = (id) => children.get(id) ?? [];
	const unitsBelow = (item) => childrenOf(item.id).flatMap((child) => [...isUnit$1(child) && child.disposition !== "wontfix" ? [child] : [], ...unitsBelow(child)]);
	const finished = (item) => {
		if (item.disposition === "wontfix") return true;
		if (isUnit$1(item)) return item.delivered === true;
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
	const query = filter.query.trim().toLowerCase();
	const { chip } = filter;
	if (query === "" && chip === null) return null;
	return (item) => (query === "" || item.title.toLowerCase().includes(query) || item.id.toLowerCase().includes(query)) && (chip === null || tree.passes(chip, item));
}
/**
* The rows of the tree, every entry after its parent. Without a filter, the unfinished children
* of an open node show, the finished ones once the fold asks for them. With a search or a chip,
* only the matches and their ancestors stay, finished matches too, whatever the fold says.
*/
function treeRows(tree, fold, filter) {
	const matches = matcher(filter, tree);
	const rows = [];
	/** Appends the rows under `parent` while `showing`; answers whether any shows. */
	const visit = (parent, depth, showing) => {
		let any = false;
		for (const item of tree.childrenOf(parent)) {
			const at = rows.length;
			const kids = tree.childrenOf(item.id);
			const open = fold.open.has(item.id);
			const shown = matches !== null ? matches(item) : showing && (!tree.finished(item) || fold.done.has(parent ?? ""));
			const below = visit(item.id, depth + 1, shown && open);
			if (!shown && !(matches !== null && below)) continue;
			rows.splice(at, 0, {
				...rowOf(tree, item),
				depth,
				parent,
				expanded: kids.length === 0 ? null : matches !== null ? below : open,
				finished: matches === null ? finishedOf(tree, kids, fold, item.id) : null
			});
			any = true;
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
	return {
		id: item.id,
		type: item.type,
		title: item.title,
		state,
		next: tree.isNext(item),
		startable: isUnit$1(item) && state !== "done" && state !== "wontfix",
		progress: progressOf(tree, item),
		mark: markOf$1(tree, item, state)
	};
}
function stateOf(tree, item) {
	if (item.disposition === "wontfix") return "wontfix";
	if (tree.finished(item)) return "done";
	if (item.blocked.length > 0) return "blocked";
	if (isUnit$1(item)) return item.delivery === "open" ? "todo" : "doing";
	if (item.maturity === "raw") return "raw";
	return tree.unitsBelow(item).some((u) => u.delivery !== "open") ? "doing" : "todo";
}
function progressOf(tree, item) {
	if (isUnit$1(item)) {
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
function markOf$1(tree, item, state) {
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
function expand(fold, id, open) {
	const next = new Set(fold.open);
	if (open) next.add(id);
	else next.delete(id);
	return {
		...fold,
		open: next
	};
}
const byId$1 = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
/** The earliest date first, a todo without date after all with one, ties by id. */
function byDue$1(a, b) {
	if (a.due === b.due) return byId$1(a, b);
	if (a.due === null) return 1;
	if (b.due === null) return -1;
	return a.due < b.due ? -1 : 1;
}
/** The open todos and, once the details arrived, the done ones. */
function todoRows({ data, details }) {
	const known = details?.kind === "details" ? details : null;
	return [...data.todos, ...known?.doneTodos ?? []].sort(byDue$1).map((todo) => {
		const review = known?.todoReviews.find((entry) => entry.id === todo.id);
		const finishable = todo.done === null;
		return {
			id: todo.id,
			kind: "todo",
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
	return [...data.debts, ...held].sort(byId$1).map((debt) => ({
		id: debt.id,
		kind: "debt",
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
		const node = keyed(treeRow(row, actions, filtered ? null : tree), `row:${row.id}`);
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
function keys(event, grid, { rows, filtered }, actions, tree) {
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
			if (row.expanded === false && !filtered) tree.expand(row.id, true);
			else if (rows[at + 1]?.parent === row.id) go(all[at + 1]);
			break;
		case "ArrowLeft":
			if (row.expanded === true && !filtered) tree.expand(row.id, false);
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
			return causeOf$1(await frame.plugin.request(request, {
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
			details = await frame.plugin.request(requirementRequests.details, project);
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
		start: ({ id, title }, opener) => host.start({
			id,
			title,
			built: false
		}, opener),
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
function causeOf$1(answer) {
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
// src/host/plugin-ui/runs/compose-model.ts
/** The pipeline a run follows unless another one is picked. */
const preferred = (pipelines) => pipelines.includes("default") ? "default" : pipelines[0] ?? "default";
function offeredIds(offered) {
	return new Set(offered.filter((item) => item.type !== "feature").map((item) => item.id));
}
/**
* The dialog as it opens: the last start, as far as it is still offered, in a new worktree, not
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
* The dialog reopened from `kept`, the run it held before Orca dropped its frame, as far as its
* items are still offered. A pipeline that is gone gives way to the preferred one, and the steps
* left out and the setups typed for it go with it. `dropped` names the ids that are gone.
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
/** A click on an offer: it goes to the end of the selection with every step, or leaves it when it was chosen. */
function toggle$1(compose, id) {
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
	return (missing.length > 0 ? missing : ids).reduce(toggle$1, compose);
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
		parallel: compose.worktree && compose.parallel,
		max,
		only,
		setups
	};
}
const isUnit = (item) => item.type === "story" || item.type === "bug";
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
/** The earliest due first, todos without one last. */
const byDue = (a, b) => a.due === b.due ? byId(a, b) : a.due === null ? 1 : b.due === null || a.due < b.due ? -1 : 1;
function markOf(item, texts) {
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
		mark: markOf(item, texts),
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
	const units = items.filter(isUnit).sort(byId);
	const below = (feature) => units.filter((unit) => unit.parent === feature.id);
	const features = items.filter((item) => item.type === "feature" && below(item).length > 0);
	return [...features, ...units.filter((unit) => !features.some((f) => f.id === unit.parent))].sort(byId).flatMap((head) => {
		if (isUnit(head)) return finds(head, query) ? [single(head, chosen, "single", texts)] : [];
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
			offers: flat("debt", byId)
		},
		{
			name: c.todos,
			offers: flat("todo", byDue)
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
		if (title === void 0) throw new Error(`compose-model: chosen id ${id} is not in the offer of runs.offer; a bug in the dialog, report it`);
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
		reason: obstacleText(obstacle, texts)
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
/** What the dialog shows. Every way the check is not passed locks the start; `runs.start` checks again. */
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
/** The search over the offer. Esc empties a filled field before it closes the dialog. */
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
	const col = el("section", "a-col a-offer-col", el("div", "a-search-bar", search));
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
		act.change(toggle$1(host.compose, pick.id));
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
function preRow(row) {
	const c = texts.compose;
	const mark = el("span", row.ok ? "a-pre-mark ok" : "a-pre-mark bad", row.ok ? "✓" : "✕");
	mark.setAttribute("role", "img");
	mark.setAttribute("aria-label", row.ok ? c.preOk : c.preMissing);
	const text = el("div", "a-pre-text", el("span", "", row.label));
	if (row.reason !== null) text.append(el("span", "a-pre-why", row.reason));
	return el("div", "a-pre", mark, text);
}
/** What the head says next to the title: the met conditions in a line, the button that shows them. */
function preSummary(pre, host, act) {
	const c = texts.compose;
	if (pre.metText === null) return [];
	const flip = button("a-btn ghost sm", () => {
		host.preOpen = !host.preOpen;
		act.draw();
	}, host.preOpen ? c.preHide : c.preShow);
	flip.dataset.key = "pre-open";
	flip.setAttribute("aria-expanded", String(host.preOpen));
	return [
		el("span", "a-hint a-pre-sum", el("span", "a-pre-mark ok", "✓"), pre.metText),
		el("span", "a-grow"),
		flip
	];
}
/** The start conditions: what is missing always, what is met on request; nothing while there is nothing to check. */
function preCard(pre, host, act) {
	const c = texts.compose;
	switch (pre.kind) {
		case "none": return [];
		case "checking": {
			const wait = el("span", "a-hint a-pre-sum", el("span", "a-spin"), c.checking);
			return [el("section", "a-card", cardHead(c.preTitle, wait))];
		}
		case "bad": {
			const body = el("div", "a-card-body", el("span", "a-bad-text", pre.text));
			return [el("section", "a-card", cardHead(c.preTitle), body)];
		}
		case "list": {
			const shown = [...pre.missing, ...host.preOpen ? pre.met : []];
			return [el("section", "a-card", cardHead(c.preTitle, ...preSummary(pre, host, act)), ...shown.length === 0 ? [] : [el("div", "a-card-body", ...shown.map(preRow))])];
		}
	}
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
function group(match, n) {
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
		task: group(task, 1) === " " ? "open" : "done",
		inlines: parseInline(group(task, 2))
	};
}
/** Items of one kind of list; an indented line that starts no item continues the item above. */
function readList(lines, at, ordered) {
	const raw = [];
	const taken = takeWhile(lines, at, (line) => {
		const item = ITEM.exec(line);
		if (item !== null && /\d/.test(group(item, 2)) === ordered) {
			raw.push({
				indent: group(item, 1),
				text: group(item, 3)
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
	if (item !== null) return readList(lines, at, /\d/.test(group(item, 2)));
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
	if (fence !== null) return readFence(lines, at, group(fence, 1));
	const heading = HEADING.exec(line);
	if (heading !== null) return {
		block: {
			kind: "heading",
			level: group(heading, 1).length,
			inlines: parseInline(group(heading, 2))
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
	frame.plugin.request(runsRequests.runsRead, {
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
/** Opens the entry in Orca's editor (`item.open`); a refusal lands in `editError`. */
function editRead(state, project, done) {
	if (state.answer?.kind !== "text") return;
	state.editError = null;
	const land = (reason) => {
		state.editError = reason;
		done();
	};
	frame.plugin.request(requests.itemOpen, {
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
// src/host/plugin-ui/runs/css.ts
/** At this width and below the read view lies over the offer, with "Back"; above it, beside the offer. */
const NARROW_READ = "(max-width:700px)";
const RUNS_CSS = [
	`
.a-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;flex:none;min-height:30px;padding:0 12px;border-radius:6px;border:1px solid var(--orca-primary);font-size:13px;font-weight:500;cursor:pointer;background:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background))}
.a-btn.secondary{background:var(--orca-background);border-color:var(--orca-border);color:var(--orca-foreground);font-weight:400}
.a-btn.secondary:not(:disabled):hover{background:var(--orca-accent)}
.a-btn.ghost{background:transparent;border-color:transparent;color:var(--orca-foreground);font-weight:400}
.a-btn.ghost:not(:disabled):hover{background:var(--orca-muted)}
.a-btn.danger{background:var(--orca-destructive);border-color:var(--orca-destructive);color:var(--orca-destructive-foreground,var(--orca-background))}
.a-btn.sm{min-height:24px;padding:0 10px;font-size:12px}
.a-btn:disabled{opacity:.6;cursor:default}
.a-btn:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-spin{width:12px;height:12px;flex:none;box-sizing:border-box;border-radius:999px;border:2px solid currentColor;border-right-color:transparent;animation:a-spin .8s linear infinite}
@keyframes a-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.a-spin{animation:none}}
.a-eyebrow{font-size:13px;font-weight:600;color:var(--orca-foreground)}
.a-num{font-variant-numeric:tabular-nums;font-size:12px;font-weight:400;color:var(--orca-muted-foreground)}
.a-tags{display:flex;gap:6px;flex-wrap:wrap}
.a-tag{font-size:12px;padding:2px 8px;border-radius:999px;background:var(--orca-muted);color:var(--orca-foreground)}
.a-card{border:1px solid var(--orca-border);border-radius:10px;background:var(--orca-card);overflow:hidden}
.a-card-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding:10px 14px;border-bottom:1px solid var(--orca-border)}
.a-card-hint{flex-basis:100%;font-size:12px;color:var(--orca-muted-foreground)}
.a-line{position:relative;display:flex;align-items:center;gap:8px;min-height:32px;box-sizing:border-box;padding:0 14px;font-size:14px}
.a-line:not(:hover):not(:focus-within) .a-quiet{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.a-line-title{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a-line-grow{flex:1 1 0;min-width:8px}
.a-line[tabindex]:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.a-quiet,.a-side,.a-mark{flex:none;font-size:12px;color:var(--orca-muted-foreground);white-space:nowrap}
.a-pos{width:18px;flex:none;text-align:right;font-size:12px;font-variant-numeric:tabular-nums;color:var(--orca-muted-foreground)}
.a-mark.accent{color:var(--orca-primary);font-weight:600}
.a-mark.danger{color:var(--orca-destructive);font-weight:600}
.a-sign{width:14px;height:14px;flex:none;display:flex;align-items:center;justify-content:center;color:var(--orca-muted-foreground)}
.a-sign::before{content:"";box-sizing:border-box;width:10px;height:10px;border-radius:999px;border:1.5px solid currentColor}
.a-sign.t-accent{color:var(--orca-primary)}
.a-sign.t-accent::before{background:linear-gradient(90deg,currentColor 50%,transparent 50%);animation:a-pulse 1.6s ease-in-out infinite}
@keyframes a-pulse{0%,100%{opacity:1}50%{opacity:.4}}
@media (prefers-reduced-motion:reduce){.a-sign.t-accent::before{animation:none}}
.a-sign.t-success::before{background:currentColor;opacity:.45}
.a-sign.t-warning::before{border-style:dotted;border-width:2px}
.a-sign.t-danger{color:var(--orca-destructive)}
.a-sign.t-danger::before{background:currentColor}
`,
	`
.a-page{flex:1;min-height:0;display:flex;flex-direction:column;gap:var(--t-page-gap);padding:var(--t-page-top) var(--t-page-side) 0;box-sizing:border-box;overflow-y:auto;scrollbar-gutter:stable}
.a-head{min-height:var(--t-head-row);flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--orca-border)}
.a-name{font-size:15px;font-weight:600}
.a-head-end{margin-left:auto}
.a-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(240px,360px) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:20px}
.a-runs{align-self:start;max-height:calc(100% - 32px);overflow-y:auto;padding:4px 0}
button.a-run{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:8px;min-height:32px;padding:0 14px 0 11px;border-left:3px solid transparent;font-size:14px;cursor:pointer}
button.a-run:hover{background:var(--orca-accent)}
button.a-run:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
button.a-run[aria-current=true]{background:var(--orca-muted);border-left-color:var(--orca-primary)}
button.a-run[aria-current=true] .a-line-title{font-weight:600}
.a-wait{display:flex;align-items:center;gap:8px;padding:28px 14px;font-size:13px;color:var(--orca-muted-foreground)}
.a-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:40px 24px;text-align:center}
.a-empty-title{font-size:15px;font-weight:600}
.a-empty-hint{max-width:440px;font-size:13px;line-height:1.45;color:var(--orca-muted-foreground)}
.a-error{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:10px;border:1px solid var(--orca-destructive);color:var(--orca-destructive);font-size:14px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
@media (max-width:899px){
.a-page{padding-bottom:24px}
.a-body{flex:none;display:flex;flex-direction:column}
.a-runs{max-height:none;overflow:visible;align-self:stretch}
.a-main{flex:none;overflow:visible}
}
.a-error-text{white-space:pre-wrap}
.a-btn[hidden]{display:none}
.t-banner{flex:none!important;padding:8px 16px;border-bottom:1px solid var(--orca-destructive);color:var(--orca-destructive);overflow-wrap:anywhere}
.t-banner[hidden]{display:none}
.a-content{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px}
@media (max-width:899px){.a-content{flex:none}}
`,
	`
.a-main{min-width:0;min-height:0;overflow-y:auto;padding:0 2px 32px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px}
.a-run-head{display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px 16px}
.a-run-titles{flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:4px}
.a-title{margin:0;display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600;overflow-wrap:anywhere}
.a-title .a-mark{font-weight:400}
.a-meta{font-size:12px;color:var(--orca-muted-foreground);font-variant-numeric:tabular-nums}
.a-acts{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.a-acts-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.a-facts{display:flex;flex-wrap:wrap;gap:6px 24px;font-size:13px}
.a-fact{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 6px;min-width:0}
.a-fact-label{font-size:12px;color:var(--orca-muted-foreground)}
.a-fact-value{font-weight:600;min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.a-notice{font-size:12px;line-height:1.45;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.a-fail{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:10px;border:1px solid var(--orca-destructive);color:var(--orca-destructive);font-size:13px;line-height:1.45;overflow-wrap:anywhere;white-space:pre-wrap}
.a-rows{display:flex;flex-direction:column;padding:4px 0}
.a-empty-row{padding:10px 14px;font-size:13px;color:var(--orca-muted-foreground)}
.a-done{padding:12px 14px;border-radius:10px;border:1px solid var(--orca-border);font-size:13px;line-height:1.45;overflow-wrap:anywhere}
`,
	`
.a-x:focus-visible{outline:2px solid var(--orca-ring);outline-offset:2px}
.a-scrim{position:fixed;inset:0;background:color-mix(in srgb,var(--orca-background) 70%,transparent);display:flex;align-items:center;justify-content:center;z-index:50}
.a-dialog{width:min(1120px,calc(100vw - 32px));height:min(820px,calc(100vh - 32px));display:flex;flex-direction:column;background:var(--orca-background);border:1px solid var(--orca-border);border-radius:14px;overflow:hidden}
.a-dlg-head{display:flex;align-items:center;gap:12px;padding:14px 16px 12px 24px;border-bottom:1px solid var(--orca-border)}
.a-dlg-head h2{flex-grow:1;min-width:0;margin:0;font-size:15px;font-weight:600}
.a-dlg-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}
.a-col{min-width:0;min-height:0;overflow-y:auto;padding:16px 24px 20px;display:flex;flex-direction:column;gap:16px}
.a-col+.a-col{border-left:1px solid var(--orca-border)}
.a-col>*{flex-shrink:0}
.a-dialog .a-card-head{align-items:center;min-height:44px;box-sizing:border-box;padding:6px 10px 6px 14px}
.a-dlg-alert{padding:10px 24px;border-top:1px solid var(--orca-destructive);color:var(--orca-destructive);font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere}
.a-dlg-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 24px;border-top:1px solid var(--orca-border);background:var(--orca-card)}
.a-foot-text{flex:1 1 200px;min-width:0;font-size:13px;color:var(--orca-muted-foreground)}
.a-foot-text.bad,.a-bad-text{color:var(--orca-destructive)}
.a-hint{font-size:12px;line-height:1.45;color:var(--orca-muted-foreground)}
.a-grow{flex-grow:1}
.a-note{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--orca-muted-foreground)}
.a-result{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:10px;border:1px solid var(--orca-border);font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.a-result.bad{border-color:var(--orca-destructive);color:var(--orca-destructive)}
.a-grip{all:unset;box-sizing:border-box;width:24px;height:32px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;color:var(--orca-muted-foreground);cursor:grab;touch-action:none;user-select:none;letter-spacing:-2px}
.a-grip:hover{background:var(--orca-muted);color:var(--orca-foreground)}
.a-grip:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px;color:var(--orca-foreground)}
.a-x{all:unset;box-sizing:border-box;width:28px;height:28px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;font-size:16px;color:var(--orca-muted-foreground);cursor:pointer}
.a-x:hover{background:var(--orca-muted);color:var(--orca-foreground)}
.a-x:disabled{opacity:.4;cursor:default}
@media (max-width:639px){
.a-dlg-head{padding:10px 8px 10px 16px}
.a-dlg-body{display:flex;flex-direction:column;overflow-y:auto}
.a-col{flex:none;overflow:visible;padding:0 16px 16px}
.a-col+.a-col{border-left:0;border-top:1px solid var(--orca-border);padding-top:16px}
.a-dlg-foot,.a-dlg-alert{padding-left:16px;padding-right:16px}
}
.a-switch{display:inline-flex;align-items:center;gap:8px;min-height:24px;font-size:13px;cursor:pointer}
.a-switch input{width:14px;height:14px;margin:0;accent-color:var(--orca-primary)}
.a-switch input:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-select{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-size:13px}
.a-select:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
`,
	`
.a-offer-col{padding-top:0;scroll-padding-top:58px}
.a-search-bar{position:sticky;top:0;z-index:1;margin:0 -8px;padding:16px 8px 8px;background:var(--orca-background)}
.a-search{box-sizing:border-box;width:100%;height:30px;padding:0 10px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-size:13px}
.a-search:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-group{display:flex;flex-direction:column}
.a-group-head{display:flex;align-items:baseline;gap:8px;padding:0 8px 6px}
.a-line.a-offer{padding:0 4px 0 8px;border-radius:6px}
.a-offer-hit{flex:1;min-width:0;align-self:stretch;display:flex;align-items:center;gap:8px;cursor:pointer}
.a-offer:hover{background:var(--orca-accent)}
.a-read-btn{all:unset;box-sizing:border-box;width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;color:var(--orca-muted-foreground);cursor:pointer}
.a-read-btn:hover{background:var(--orca-muted);color:var(--orca-foreground)}
.a-read-btn.on{background:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background))}
.a-read-btn:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px;color:var(--orca-foreground)}
.a-offer.on{background:var(--orca-muted)}
.a-offer.k-parent .a-line-title{font-weight:600}
.a-offer.k-child{padding-left:30px}
.a-offer input{flex:none;width:14px;height:14px;margin:0;accent-color:var(--orca-primary)}
.a-offer input:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-offer .a-quiet{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.a-offer:hover .a-mark,.a-offer:focus-within .a-mark{display:none}
.a-offer-note{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:12px 8px;font-size:13px;line-height:1.45;color:var(--orca-muted-foreground)}
`,
	`
.a-card-body{display:flex;flex-direction:column;gap:10px;padding:10px 14px 12px}
.a-card-bar{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;padding:8px 14px;border-bottom:1px solid var(--orca-border)}
.a-dropped summary{cursor:pointer;border-radius:4px}
.a-dropped summary:focus-visible{outline:2px solid var(--orca-ring);outline-offset:2px}
.a-dropped ul{margin:4px 0 0;padding-left:18px}
.a-picked{display:flex;flex-direction:column;list-style:none;margin:0;padding:0}
.a-pick-box+.a-pick-box{border-top:1px solid var(--orca-border)}
.a-pick-box{display:flex;flex-direction:column}
.a-line.a-pick{gap:6px;min-height:36px;padding:0 8px 0 2px;border-left:3px solid transparent}
.a-pick.drag{border-left-color:var(--orca-primary);background:var(--orca-muted)}
.a-pick.bad{border-left-color:var(--orca-destructive)}
.a-pick:hover .a-mark,.a-pick:focus-within .a-mark{display:none}
.a-pick-acts{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:4px;flex:0 1 auto;min-width:0}
.a-pick-acts .a-id{min-width:0;margin-right:4px;overflow:hidden;text-overflow:ellipsis}
.a-pick-acts .a-chip,.a-pick-acts .a-x{flex:none}
.a-pick-why{padding:0 14px 8px 59px;font-size:12px;line-height:1.45;color:var(--orca-destructive);overflow-wrap:anywhere}
.a-chip{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:999px;font-size:12px;border:1px solid var(--orca-border);color:var(--orca-foreground);cursor:pointer}
.a-chip:hover{background:var(--orca-accent)}
.a-chip:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-chip[aria-pressed=false]{color:var(--orca-muted-foreground);border-style:dashed}
.a-pick-acts .a-chip[aria-pressed=false]{text-decoration:line-through}
.a-drop-empty{display:flex;flex-direction:column;gap:4px;padding:20px 16px;text-align:center;font-size:13px;line-height:1.45;color:var(--orca-muted-foreground)}
.a-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}
.a-field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--orca-muted-foreground)}
.a-field input{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font-family:ui-monospace,monospace;font-size:12px}
.a-field input:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-field input:disabled{opacity:.5}
.a-pre{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.4}
.a-pre-mark{flex:none;width:14px;text-align:center;font-weight:600}
.a-pre-mark.ok{color:var(--orca-muted-foreground)}
.a-pre-mark.bad{color:var(--orca-destructive)}
.a-pre-text{display:flex;flex-direction:column;gap:4px;flex-grow:1;min-width:0}
.a-pre-why{font-size:12px;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.a-pre-sum{display:inline-flex;align-items:center;gap:6px}
@media (max-width:639px){
.a-form{grid-template-columns:minmax(0,1fr)}
}
`,
	`
.a-dlg-main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);grid-template-rows:minmax(0,1fr)}
.a-dlg-main>.a-dlg-body{grid-area:1/1/2/3;min-height:0}
.a-read{grid-area:1/2/2/3;z-index:2;min-width:0;min-height:0;display:flex;flex-direction:column;margin-left:12px;background:var(--orca-background);border-left:1px solid var(--orca-border);box-shadow:-12px 0 0 var(--orca-background)}
.a-read:focus{outline:none}
.a-read-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 12px 10px 24px;border-bottom:1px solid var(--orca-border)}
.a-read-titles{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:2px}
.a-read-title{margin:0;font-size:14px;font-weight:600;line-height:1.4;overflow-wrap:anywhere}
.a-read-info{font-size:12px;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.a-read-body{flex:1;min-height:0;overflow-y:auto;padding:16px 24px 24px;display:flex;flex-direction:column;gap:12px}
.a-read-body>*{flex-shrink:0}
.a-read-detail{font-family:ui-monospace,monospace;font-size:12px;overflow-wrap:anywhere}
.a-btn.a-read-back{display:none}
@media (max-width:700px){
.a-read{grid-area:1/1/2/3;border-left:0;margin-left:0;box-shadow:none}
.a-btn.a-read-back{display:inline-flex}
.a-btn.a-read-close{display:none}
.a-read-head{padding:10px 12px 10px 8px}
.a-read-body{padding:12px 16px 20px}
}
`,
	`
.a-md{display:flex;flex-direction:column;gap:10px;font-size:13px;line-height:1.55;color:var(--orca-foreground);overflow-wrap:anywhere}
.a-md>*{margin:0}
.a-md h1,.a-md h2,.a-md h3,.a-md h4,.a-md h5,.a-md h6{margin:6px 0 0;font-size:13px;font-weight:600;line-height:1.4}
.a-md h1{font-size:15px}
.a-md h2{font-size:14px}
.a-md>:first-child{margin-top:0}
.a-md ul,.a-md ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:2px}
.a-md li.task{list-style:none;margin-left:-20px;display:flex;gap:6px}
.a-md .a-md-box{flex:none;width:16px;color:var(--orca-muted-foreground)}
.a-md .a-md-box.done{color:var(--orca-primary)}
.a-md code{font-family:ui-monospace,monospace;font-size:12px;padding:1px 2px;border-radius:3px;background:var(--orca-muted)}
.a-md pre{padding:10px 12px;border-radius:8px;background:var(--orca-muted);overflow-x:auto;white-space:pre}
.a-md pre code{padding:0;background:none}
.a-md blockquote{padding-left:12px;border-left:3px solid var(--orca-border);color:var(--orca-muted-foreground)}
.a-md hr{width:100%;border:0;border-top:1px solid var(--orca-border)}
.a-md table{border-collapse:collapse;font-size:12px;display:block;overflow-x:auto}
.a-md td{padding:4px 8px;border:1px solid var(--orca-border);vertical-align:top}
.a-md tr:first-child td{font-weight:600}
`
].join("");
// src/host/plugin-ui/runs/compose-dialog.ts
/** A start creates a worktree, the run's tasks and the coordinator: more than Orca's 30 s. */
const START_TIMEOUT_MS$1 = 12e4;
/** Typing in a field checks once it rests, not once per key. */
const CHECK_DELAY_MS = 250;
let open$1 = null;
const scrim$1 = el("div", "a-scrim");
/** What had the focus before the dialog opened; closing gives it back. */
let opener = null;
/** The view of the dialog now; null while there is no offer. */
function viewOf$1(d) {
	if (d.offer?.kind !== "offer") return null;
	const { compose, dropped, steps, fix, checks, query } = d;
	const { items, agents } = d.offer;
	return composeView({
		items,
		dropped,
		compose,
		steps,
		fix,
		offers: agents.kind === "agents" ? agents.agents : [],
		checks,
		query
	}, texts);
}
const worded$1 = (problem) => {
	const { cause, next } = workspaceMessage(problem);
	return `${cause} ${next}`;
};
/**
* Opens the dialog and fills it from `runs.offer` and the last composed run; with `chosen`, those
* items instead of the last run's.
*/
function openCompose(host, chosen) {
	openWith(host, "", (offer) => {
		const last = host.memory.last();
		if (chosen === void 0) return prefill(last, offer.items, offer.pipelines);
		return {
			compose: prefillChosen(chosen, last, offer.items, offer.pipelines),
			dropped: []
		};
	});
}
/**
* Reopens the dialog with the run it held when Orca dropped the editor's frame, as far as its
* items are still offered. A dialog that is open already stays as it is.
*/
function resumeCompose(host, draft) {
	if (open$1 !== null) return;
	openWith(host, draft.query, (offer) => resume(draft.run, offer.items, offer.pipelines));
}
function openWith(host, query, fill) {
	const fresh = prefill(null, [], []);
	const mine = {
		host,
		offer: null,
		compose: fresh.compose,
		dropped: fresh.dropped,
		query,
		paramsOpen: false,
		preOpen: false,
		droppedOpen: false,
		result: null,
		drag: null,
		steps: null,
		fix: null,
		checks: null,
		checkSeq: 0,
		checkTimer: null,
		focusSearch: true,
		reading: null,
		focusNext: null
	};
	opener = document.activeElement;
	open$1 = mine;
	draw$1();
	askOffer(host.project).then((offer) => {
		if (open$1 !== mine) return;
		mine.offer = offer;
		if (offer.kind === "offer") {
			const filled = fill(offer);
			mine.compose = filled.compose;
			mine.dropped = filled.dropped;
			recheck$1(mine);
		}
		draw$1();
	});
}
async function askOffer(project) {
	try {
		const answer = await frame.plugin.request(runsRequests.runsOffer, project);
		return answer.kind === "no-workspace" ? {
			kind: "error",
			cause: worded$1(answer.problem)
		} : answer;
	} catch {
		return {
			kind: "error",
			cause: texts.runs.requestFailed
		};
	}
}
/** Drops the last answer and asks `runs.check` for the current selection, after a short rest. */
function recheck$1(d) {
	d.checks = null;
	d.checkSeq += 1;
	const seq = d.checkSeq;
	if (d.checkTimer !== null) clearTimeout(d.checkTimer);
	d.checkTimer = setTimeout(() => {
		d.checkTimer = null;
		askChecks({
			...d.host.project,
			items: takenIds(d.compose),
			pipeline: d.compose.pipeline
		}).then((checks) => {
			if (d.checkSeq !== seq) return;
			d.checks = checks;
			const usable = checks.kind === "checks" && checks.pipeline.kind === "ok" ? checks.pipeline : null;
			d.steps = usable?.steps ?? null;
			d.fix = usable?.fix ?? null;
			if (open$1 === d) draw$1();
		});
	}, CHECK_DELAY_MS);
}
async function askChecks(request) {
	try {
		const answer = await frame.plugin.request(runsRequests.runsCheck, request);
		return answer.kind === "no-workspace" ? {
			kind: "error",
			cause: worded$1(answer.problem)
		} : answer;
	} catch {
		return {
			kind: "error",
			cause: texts.runs.requestFailed
		};
	}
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
	const shown = scrim$1.querySelector(".a-read-body");
	if (shown !== null) shown.scrollTop = 0;
	fetchRead(reading, d.host.project, () => redrawRead(d, reading));
	draw$1();
}
const redrawRead = (d, reading) => {
	if (open$1 === d && d.reading === reading) draw$1();
};
/** Leaves the read view; the focus goes back to the entry's "Read". */
function closeRead(d) {
	if (d.reading === null) return;
	d.focusNext = `read:${d.reading.id}`;
	d.reading = null;
	draw$1();
}
/** The pane of the read view for `reading`; its answers redraw only while it is still the one shown. */
function readNode(d, reading) {
	const redraw = () => redrawRead(d, reading);
	return readPane(reading, {
		close: () => closeRead(d),
		retry: () => {
			d.focusNext = "read";
			fetchRead(reading, d.host.project, redraw);
			draw$1();
		},
		edit: () => editRead(reading, d.host.project, redraw)
	});
}
/** A start that waits keeps the dialog: its answer has to land somewhere. */
function close$1() {
	if (open$1 === null || open$1.result === "busy") return;
	if (open$1.checkTimer !== null) clearTimeout(open$1.checkTimer);
	open$1.host.memory.keepDraft(null);
	open$1 = null;
	draw$1();
	if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
}
async function start$2(d) {
	const request = viewOf$1(d)?.request ?? null;
	if (request === null) return;
	d.result = "busy";
	d.host.memory.keepDraft(null);
	draw$1();
	const answer = await askStart(d.host.project, request);
	if (answer.kind === "started") {
		const { items, pipeline, only, max } = request;
		d.host.memory.keep({
			items,
			pipeline,
			only,
			max
		});
		d.host.memory.keepDraft(null);
		if (open$1 === d) open$1 = null;
		draw$1();
		d.host.started(answer.runId);
		return;
	}
	d.result = {
		title: texts.compose.errorTitle,
		message: answer.message
	};
	recheck$1(d);
	if (open$1 === d) draw$1();
}
/** The started run's id, or why none started: the refusal word for word. */
async function askStart(project, request) {
	const failed = (message) => ({
		kind: "failed",
		message
	});
	try {
		const answer = await frame.plugin.request(runsRequests.runsStart, {
			...project,
			...request
		}, { timeoutMs: START_TIMEOUT_MS$1 });
		switch (answer.kind) {
			case "started": return answer;
			case "refused": return failed(answer.cause);
			case "runner-failed": return failed(answer.code === null ? answer.cause : texts.compose.runnerAnswered(answer.code, answer.cause));
			case "no-workspace": return failed(worded$1(answer.problem));
		}
	} catch {
		return failed(texts.runs.requestFailed);
	}
}
function change$1(d, compose) {
	const checked = takenIds(d.compose).join(" ") !== takenIds(compose).join(" ");
	d.compose = compose;
	if (checked) recheck$1(d);
	draw$1();
}
function pickPipeline$1(d, pipeline) {
	d.compose = {
		...d.compose,
		pipeline,
		off: {},
		setups: {}
	};
	d.steps = null;
	d.fix = null;
	recheck$1(d);
	draw$1();
}
/** Why there is no offer: `runs.offer` has not answered yet, or it answered without one. */
function offerNote(cause) {
	const c = texts.compose;
	if (cause === null) return el("section", "a-col", loadingNote(c.loading));
	const box = el("div", "a-result bad", el("strong", "", c.offerErrorTitle), el("span", "", cause));
	box.setAttribute("role", "alert");
	return el("section", "a-col", box);
}
/** The body with the offer; `foot` updates the foot without a rebuild. */
function body(d, offer, view, foot) {
	const offerNode = offerCol(view, {
		query: d.query,
		reading: d.reading?.id ?? null
	}, {
		choose: (ids) => change$1(d, toggleOffer(d.compose, ids)),
		search: (query) => {
			d.query = query;
			draw$1();
		},
		read: (id, title) => openRead(d, id, title)
	});
	const pre = el("div", "a-pre-box");
	const act = {
		change: (compose) => change$1(d, compose),
		pickPipeline: (pipeline) => pickPipeline$1(d, pipeline),
		draw: draw$1,
		typed: (max) => {
			d.compose = {
				...d.compose,
				max
			};
			keepDraft(d);
			recheck$1(d);
			const next = viewOf$1(d);
			if (next === null) return;
			foot(next);
			pre.replaceChildren(...preCard(next.pre, d, act));
		}
	};
	pre.append(...preCard(view.pre, d, act));
	const right = el("section", "a-col", picksCard(view, d, act), pipelineCard(view, offer.pipelines, d, act), paramsCard(view, d, act), pre);
	right.setAttribute("aria-label", texts.compose.picksTitle);
	if (d.reading !== null) right.setAttribute("inert", "");
	if (d.reading !== null && matchMedia("(max-width:700px)").matches) offerNode.setAttribute("inert", "");
	return el("div", "a-dlg-body", offerNode, right);
}
function dialogNode$1(d) {
	const c = texts.compose;
	const closeButton = button("a-x", close$1, "×");
	closeButton.dataset.key = "close";
	closeButton.setAttribute("aria-label", c.close);
	const title = el("h2", "", c.title);
	title.id = "a-dlg-title";
	const footText = el("span", "a-foot-text");
	footText.setAttribute("role", "status");
	const busy = d.result === "busy";
	const startButton = button("a-btn", () => void start$2(d), ...busy ? [el("span", "a-spin"), c.starting] : [c.start]);
	startButton.dataset.key = "start";
	const cancel = button("a-btn ghost", close$1, c.cancel);
	cancel.dataset.key = "cancel";
	cancel.disabled = busy;
	const foot = (view) => {
		footText.textContent = view.foot;
		footText.className = view.footBad ? "a-foot-text bad" : "a-foot-text";
		startButton.disabled = !view.canStart || d.result === "busy";
	};
	const view = viewOf$1(d);
	let main;
	if (d.offer?.kind !== "offer" || view === null) {
		startButton.disabled = true;
		main = el("div", "a-dlg-body", offerNote(d.offer?.kind === "error" ? d.offer.cause : null));
	} else {
		foot(view);
		main = body(d, d.offer, view, foot);
	}
	const alert = [];
	if (d.result !== null && d.result !== "busy") {
		const box = el("div", "a-dlg-alert", el("strong", "", d.result.title), el("span", "a-error-text", d.result.message));
		box.setAttribute("role", "alert");
		alert.push(box);
	}
	const pane = d.reading === null ? [] : [readNode(d, d.reading)];
	const dialog = el("div", "a-dialog", el("div", "a-dlg-head", title, closeButton), el("div", "a-dlg-main", main, ...pane), ...alert, el("div", "a-dlg-foot", footText, cancel, startButton));
	dialog.setAttribute("role", "dialog");
	dialog.setAttribute("aria-modal", "true");
	dialog.setAttribute("aria-labelledby", title.id);
	return dialog;
}
const SCROLLERS = ".a-dlg-body,.a-col,.a-read-body";
/**
* The node that gets the focus after a rebuild: the one asked for once, else the search once, else
* the one with the same `data-key`, else "Close".
*/
function focusTarget(d, key) {
	const keep = [...scrim$1.querySelectorAll("[data-key]")];
	const asked = keep.find((node) => node.dataset.key === d.focusNext);
	d.focusNext = null;
	if (asked !== void 0) return asked;
	const search = keep.find((node) => node.dataset.key === "search");
	if (d.focusSearch && search !== void 0) {
		d.focusSearch = false;
		return search;
	}
	const target = keep.find((node) => node.dataset.key === key) ?? keep.find((node) => node.dataset.key === "close");
	if (target === void 0) throw new Error("compose dialog: no close button to focus; a bug in src/host/plugin-ui/runs/compose-dialog.ts, report it");
	return target;
}
/** Rebuilds the dialog. Focus and scroll positions go over to the new nodes, by `data-key` and by place. */
function draw$1() {
	if (open$1 === null) {
		scrim$1.remove();
		return;
	}
	keepDraft(open$1);
	const active = document.activeElement;
	const key = active instanceof HTMLElement && scrim$1.contains(active) ? active.dataset.key : void 0;
	const caret = active instanceof HTMLInputElement && ["text", "search"].includes(active.type) ? [active.selectionStart, active.selectionEnd] : null;
	const scrolls = [...scrim$1.querySelectorAll(SCROLLERS)].map((node) => node.scrollTop);
	scrim$1.replaceChildren(dialogNode$1(open$1));
	if (!scrim$1.isConnected) document.body.append(scrim$1);
	scrim$1.querySelectorAll(SCROLLERS).forEach((node, index) => {
		const top = scrolls[index];
		if (top !== void 0) node.scrollTop = top;
	});
	const target = focusTarget(open$1, key);
	target.focus();
	if (caret !== null && target instanceof HTMLInputElement && target.dataset.key === key) target.setSelectionRange(caret[0], caret[1]);
}
/**
* Hands the run of the open dialog to the memory. Until `runs.offer` answers, the dialog holds no
* run of the user's yet, and the draft it reopened from stays kept. While a start waits, nothing
* is kept; a refused start keeps the run again.
*/
function keepDraft(d) {
	if (d.offer?.kind !== "offer" || d.result === "busy") return;
	d.host.memory.keepDraft({
		run: d.compose,
		query: d.query
	});
}
/** "/" goes to the search, unless a field takes the key; a checkbox takes none. */
function toSearch(event) {
	const t = event.target;
	if (t instanceof HTMLInputElement && t.type !== "checkbox" || t instanceof HTMLSelectElement) return;
	const search = scrim$1.querySelector("[data-key=\"search\"]");
	if (search === null) return;
	event.preventDefault();
	search.focus();
}
function drop() {
	if (open$1 === null || open$1.drag === null) return;
	open$1.drag = null;
	draw$1();
}
/** Wires the pointer and the keys the open dialog answers; the editor calls it once. */
function listenForCompose() {
	document.addEventListener("pointermove", (event) => {
		const d = open$1;
		if (d === null || d.drag === null) return;
		const over = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-pick]")?.dataset.pick;
		if (over === void 0 || over === d.drag) return;
		const from = d.compose.ids.indexOf(d.drag);
		const to = d.compose.ids.indexOf(over);
		if (from < 0 || to < 0) return;
		change$1(d, {
			...d.compose,
			ids: move(d.compose.ids, from, to)
		});
	});
	document.addEventListener("pointerup", drop);
	document.addEventListener("pointercancel", drop);
	document.addEventListener("keydown", (event) => {
		if (open$1 === null) return;
		if (event.key === "Escape" && open$1.reading !== null) closeRead(open$1);
		else if (event.key === "Escape") close$1();
		else if (event.key === "/") toSearch(event);
	});
	matchMedia(NARROW_READ).addEventListener("change", () => {
		if (open$1 !== null && open$1.reading !== null) draw$1();
	});
	scrim$1.addEventListener("click", (event) => {
		if (event.target === scrim$1) close$1();
	});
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
	return {
		...entry,
		kind: "ready",
		state: merged ? texts.runs.merged : texts.runs.state[state],
		tone,
		detail: detailOf({
			...run,
			now,
			merged
		}, titles, texts)
	};
}
/** The worker answers the runs newest first; the page keeps that order. */
function pageView(answer, texts, statuses) {
	if (answer.kind === "error") return {
		kind: "error",
		message: answer.cause
	};
	const rows = answer.runs.map((run) => row(run, answer.titles, texts, statuses.get(run.runId)));
	const [first] = rows;
	if (first === void 0) return { kind: "empty" };
	return {
		kind: "runs",
		rows,
		selected: first.runId,
		notice: answer.titlesError === null ? null : texts.runs.titlesUnreadable(answer.titlesError)
	};
}
/**
* The selection after the page asked again: it stays while its run is still listed, else it goes
* to the newest. Only a list of runs has one.
*/
function selection(view, selected) {
	if (view.kind !== "runs") return null;
	return view.rows.some((r) => r.runId === selected) ? selected : view.selected;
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
function mark(tone, text) {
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
/** One fact on one line: label, value and its hint as side info, so touch and keyboard read it too. */
function factNode(fact) {
	return el("span", "a-fact", el("span", "a-fact-label", fact.label), el("span", "a-fact-value", fact.value), el("span", "a-fact-label", fact.hint));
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
	const node = el("div", "a-line", el("span", "a-pos", String(task.pos)), sign(task.tone, task.state), el("span", "a-line-title", task.label), ...task.title === null ? [] : [el("span", "a-quiet", task.title)], el("span", "a-line-grow"), ...deviates(task.tone) ? [mark(task.tone, task.state)] : []);
	node.tabIndex = 0;
	return node;
}
/** Why the runner's state is missing, and the tasks of the run. */
function tasks(detail) {
	const t = texts.runs;
	const rows = detail.tasks.length === 0 ? [el("div", "a-empty-row", t.noTasks)] : detail.tasks.map(taskRow);
	return [...detail.notice === null ? [] : [el("div", "a-notice", detail.notice)], card(t.tasksTitle, detail.tasks.length, t.tasksOrder, el("div", "a-rows", ...rows))];
}
function noteNode(note) {
	const node = el("div", note.failed ? "a-fail" : "a-done", el("strong", "", note.title), ...note.message === "" ? [] : [el("span", "", note.message)]);
	node.setAttribute("role", note.failed ? "alert" : "status");
	return node;
}
/** One run: head with sign, title, state, start and actions, its facts, then its tasks. `note` is the outcome of the last action. */
function runMain(row, act, note) {
	const controls = row.kind === "ready" ? actions$1(row.detail, act) : null;
	const head = el("div", "a-run-head", el("div", "a-run-titles", el("h2", "a-title", runSign(row), el("span", "", row.title), ...row.kind === "ready" ? [mark(row.tone, row.state)] : []), el("span", "a-meta", texts.runs.started(row.start))), ...controls === null ? [] : [controls]);
	if (row.kind === "loading") return el("main", "a-main", head, el("div", "a-card a-wait", loadingNote(texts.runs.loadingTasks)));
	const { detail } = row;
	return el("main", "a-main", head, el("div", "a-facts", ...detail.facts.map(factNode)), ...detail.merge === "close-terminal" ? [el("div", "a-notice", texts.runs.closeToMerge)] : [], ...note === null ? [] : [noteNode(note)], ...tasks(detail));
}
// src/host/plugin-ui/runs/page.ts
/** How often the page asks for the state of a run that may still change. */
const POLL_MS = 5e3;
/** Mounts the Runs page into `root`. */
function mountRuns(root, host) {
	/** null until the worker answered the first time. */
	let view = null;
	let selected = host.run;
	/** A run to select once a request made after its start lists it. */
	let startedRun = null;
	/** The outcome of the last action; a new action or another run clears it. */
	let note = null;
	/** The keys of the buttons whose request is out (`once`); their buttons stay locked. */
	const pending = /* @__PURE__ */ new Set();
	const count = el("span", "a-num");
	const composeButton = button("a-btn", () => compose(), texts.compose.open);
	const head = el("div", "a-head", el("span", "a-name", texts.runs.title), count, el("span", "a-head-end", composeButton));
	const content = el("div", "a-content");
	root.replaceChildren(el("div", "a-page", head, content));
	async function load() {
		let answer;
		try {
			answer = await frame.plugin.request(runsRequests.runsList, host.project);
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
	let retryList = false;
	let listed = null;
	/** The selected run still needs an answer or may change while its coordinator is open. */
	function selectedUnsettled(current) {
		if (selected === null) return false;
		const status = current.statuses.get(selected);
		if (status === void 0 || status.kind === "unreadable") return true;
		return status.kind === "known" && !status.coordinatorClosed;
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
	/** Selects the run started here once a list asked for after its start names it. */
	function select(runs, startedBeforeLoad) {
		if (startedBeforeLoad !== null && startedBeforeLoad === startedRun && runs.rows.some((row) => row.runId === startedBeforeLoad)) {
			selected = startedBeforeLoad;
			startedRun = null;
		} else selected = selection(runs, selected);
	}
	/** Asks for the list and draws it; `listed` holds it afterwards, null after an error. */
	async function listRuns() {
		loading = true;
		const startedBeforeLoad = startedRun;
		try {
			const answer = await load();
			if (closed) return;
			retryList = answer.kind === "error" && (retryList || listed !== null && selectedUnsettled(listed));
			const statuses = answer.kind === "runs" ? keptStatuses(answer) : /* @__PURE__ */ new Map();
			listed = answer.kind === "runs" ? {
				answer,
				statuses,
				reading: /* @__PURE__ */ new Set()
			} : null;
			view = pageView(answer, texts, statuses);
			if (view.kind === "runs") select(view, startedBeforeLoad);
			draw();
		} finally {
			loading = false;
		}
	}
	async function loadStatus(runId) {
		try {
			const answer = await frame.plugin.request(runsRequests.runsNow, {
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
	function readSelected(current) {
		if (closed || root.hidden || current !== listed) return;
		const runId = selected;
		if (runId === null || current.reading.has(runId)) return;
		current.reading.add(runId);
		loadStatus(runId).then((status) => {
			current.reading.delete(runId);
			if (closed || current !== listed || runId !== selected) return;
			current.statuses.set(runId, status);
			view = pageView(current.answer, texts, current.statuses);
			draw();
		});
	}
	/** A run started here waits to be listed, or a failed list is asked again. */
	function listPending() {
		return startedRun !== null || retryList;
	}
	async function refreshRuns() {
		if (closed || root.hidden) return;
		if (!listWanted && !listPending()) {
			if (listed !== null && selectedUnsettled(listed)) readSelected(listed);
			return;
		}
		const refreshSelection = listWanted;
		listWanted = false;
		await listRuns();
		const current = listed;
		if (closed || current === null) return;
		seen().then(() => {
			if (refreshSelection || selectedUnsettled(current)) readSelected(current);
		});
	}
	const refresh = paced(refreshRuns, 0, seen);
	function reload() {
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
				const answer = await frame.plugin.request(requests.terminalFocus, { terminal });
				reload();
				if (answer.kind === "focused") return null;
				return failed(action, answer.kind === "error" ? answer.cause : texts.runs.terminalNotFocused);
			});
		},
		merge(runId) {
			perform(`merge:${runId}`, texts.runs.merge, runsRequests.runsMerge, async () => {
				const answer = await frame.plugin.request(runsRequests.runsMerge, {
					...host.project,
					runId
				});
				reload();
				if (answer.kind !== "no-workspace") return mergeNote(answer, texts);
				const { cause, next } = workspaceMessage(answer.problem);
				return failed(texts.runs.merge, `${cause} ${next}`);
			});
		},
		busy: (key) => pending.has(key)
	};
	/** Chooses the run that just started, which the next load lists. */
	function started(runId) {
		startedRun = runId;
		note = null;
		host.choose(runId);
		reload();
	}
	function compose(chosen) {
		openCompose({
			project: host.project,
			memory: host.compose,
			started
		}, chosen);
	}
	function pick(runId) {
		startedRun = null;
		const changed = runId !== selected;
		if (changed) note = null;
		selected = runId;
		host.choose(runId);
		draw();
		if (changed && listed !== null) readSelected(listed);
	}
	const redraw = redrawOnChange(render);
	function draw() {
		redraw([
			view,
			selected,
			note,
			[...pending]
		]);
	}
	function render() {
		const active = document.activeElement;
		const key = active instanceof HTMLElement && content.contains(active) ? active.dataset.key : void 0;
		count.textContent = view === null || view.kind === "error" ? "" : String(view.kind === "runs" ? view.rows.length : 0);
		composeButton.hidden = view === null || view.kind !== "runs";
		content.replaceChildren(...body());
		if (key !== void 0) content.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
	}
	function body() {
		const t = texts.runs;
		if (view === null) return [el("div", "a-card a-wait", loadingNote(t.loading))];
		switch (view.kind) {
			case "empty": {
				const open = button("a-btn", () => compose(), texts.compose.open);
				open.dataset.key = "compose-empty";
				return [el("div", "a-card a-empty", el("span", "a-empty-title", t.emptyTitle), el("span", "a-empty-hint", t.emptyHint), open)];
			}
			case "error": {
				const box = el("div", "a-error", el("strong", "", t.errorTitle), el("span", "", view.message));
				box.setAttribute("role", "alert");
				return [box];
			}
			case "runs": {
				const row = view.rows.find((r) => r.runId === selected);
				if (row === void 0) throw new Error(`runs page: the chosen run ${selected} is not listed; a bug in src/host/plugin-ui/runs/page.ts, report it`);
				const list = el("nav", "a-card a-runs", ...view.rows.map((r) => runButton(r, r.runId === row.runId, () => pick(r.runId))));
				list.setAttribute("aria-label", t.title);
				return [...view.notice === null ? [] : [el("div", "a-notice", view.notice)], el("div", "a-body", list, runMain(row, act, note))];
			}
		}
	}
	draw();
	const draft = host.compose.draft();
	if (draft !== null) resumeCompose({
		project: host.project,
		memory: host.compose,
		started
	}, draft);
	const poll = setInterval(() => {
		if (loading || root.hidden || root.offsetParent === null) return;
		if (listPending() || listed !== null && selectedUnsettled(listed)) refresh.ask();
	}, POLL_MS);
	return {
		close() {
			closed = true;
			clearInterval(poll);
		},
		enter() {
			if (!loading) reload();
		},
		reload,
		compose: (items) => compose(items),
		show(runId) {
			started(runId);
		}
	};
}
/** One run of the list: sign, title, its state when it runs or failed, and its start. */
function runButton(row, chosen, pick) {
	const showStatus = row.kind === "ready" || chosen;
	const node = button("a-run", pick, showStatus ? runSign(row) : el("span", "a-sign"), el("span", "a-line-title", row.title), el("span", "a-line-grow"), ...row.kind === "ready" && loud(row.tone) ? [mark(row.tone, row.state)] : [], el("span", "a-side", row.start));
	node.dataset.key = `run:${row.runId}`;
	node.title = `${showStatus ? `${row.title} · ${row.state}` : row.title}\n${row.tooltip}`;
	if (chosen) node.setAttribute("aria-current", "true");
	return node;
}
// src/host/plugin-ui/settings/page.ts
const s = texts.settings;
const SETTINGS_CSS = `
.settings-card{flex:none;overflow-wrap:anywhere}
.settings-card h2{margin:0;font-size:13px;font-weight:600}
.settings-values{display:grid;grid-template-columns:fit-content(45%) minmax(0,1fr);gap:4px 12px;margin:0}
.settings-values dd,.settings-text{margin:0}
.settings-stages{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.settings-stage{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.settings-stage-info{display:flex;align-items:baseline;gap:4px 8px;flex-wrap:wrap}
`;
function mountSettings(root, project) {
	const operator = operatorActions(root, project);
	const content = el("div", "a-content", loadingNote(s.loading));
	root.replaceChildren(el("div", "a-page", el("div", "a-head", operator.action("setup", s.setup)), operator.feedback, content));
	let latest = 0;
	let closed = false;
	async function reload() {
		const revision = ++latest;
		try {
			const answer = await frame.plugin.request(projectSettingsRequests.read, project);
			if (closed || revision !== latest) return;
			switch (answer.kind) {
				case "settings":
					content.replaceChildren(...sections(answer.settings, operator.action));
					break;
				case "error":
					content.replaceChildren(failure(answer.cause, s.errorNext));
					break;
				case "no-workspace": {
					const { cause, next } = workspaceMessage(answer.problem);
					content.replaceChildren(failure(cause, next));
					break;
				}
			}
		} catch (error) {
			if (!closed && revision === latest) content.replaceChildren(failure(messageOf(error), s.errorNext));
		}
	}
	return {
		reload: () => void reload(),
		close: () => {
			closed = true;
		}
	};
}
function sections(settings, action) {
	const summary = values([
		[s.backend, settings.backend === "local" ? s.localBackend : settings.backend],
		[s.skillset, settings.skillset],
		[s.size, settings.size ?? s.unset],
		[s.risk, settings.risk === null ? s.unset : s.risks[settings.risk]]
	]);
	return [
		el("section", "a-card settings-card", el("div", "a-card-body", ...settings.initialized ? [] : [el("p", "a-note settings-text", s.uninitialized)], summary)),
		section(s.stages, settings.stages.length === 0 ? el("p", "a-note settings-text", s.noStages) : el("ul", "settings-stages", ...settings.stages.map((stage) => stageRow(stage, action)))),
		section(s.gates, settings.gates.length === 0 ? el("p", "a-note settings-text", s.noGates) : values(settings.gates.map((gate) => [gate.kind === "verify" ? gate.label : s.merge(gate.pipeline), gateValue(gate)]))),
		section(s.skills, Object.keys(settings.skills).length === 0 ? el("p", "a-note settings-text", s.noSkills) : values(Object.entries(settings.skills)))
	];
}
function gateValue(gate) {
	return el("div", "", el("code", "", gate.kind === "verify" ? gate.command : s.mergeModes[gate.mode]), el("div", "a-hint", gate.source));
}
function stageRow(stage, action) {
	const label = s.stage(stage.number, s.stageNames[stage.number]);
	return el("li", "settings-stage", el("div", "settings-stage-info", el("strong", "", label), el("span", "", stage.reached ? s.reached : s.open), el("code", "", stage.effectiveSkill.name)), ...stage.reached ? [] : [action(stage.number, s.start, s.startStage(label))]);
}
function section(title, content) {
	return el("section", "a-card settings-card", el("div", "a-card-head", el("h2", "", title)), el("div", "a-card-body", content));
}
function values(entries) {
	return el("dl", "settings-values", ...entries.flatMap(([label, value]) => [el("dt", "", label), el("dd", "", value)]));
}
function failure(cause, next) {
	const note = el("div", "a-result bad", el("strong", "", s.error), el("span", "", cause), el("span", "", next));
	note.setAttribute("role", "alert");
	return note;
}
// src/host/plugin-ui/start/css.ts
const START_CSS = `
.a-dialog.sd-dialog{width:min(600px,calc(100vw - 16px));height:auto;max-height:calc(100vh - 16px - min(12vh,96px));align-self:flex-start;margin-top:min(12vh,96px)}
.sd-sub{display:flex;flex-direction:column;gap:2px;flex-grow:1;min-width:0}
.a-dlg-head .sd-sub h2{flex-grow:0}
.sd-target{font-size:12px;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.sd-body{flex:1;min-height:0;overflow-y:auto;padding:16px 24px 20px;display:flex;flex-direction:column;gap:16px}
.sd-body>*{flex-shrink:0}
.sd-actions{display:grid;gap:4px;padding:3px;border-radius:8px;background:var(--orca-muted)}
.sd-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.sd-mode{box-sizing:border-box;min-height:28px;padding:6px 10px;border:1px solid var(--orca-border);border-radius:6px;background:var(--orca-card);cursor:pointer;display:flex;flex-direction:column;gap:2px;text-align:left;overflow-wrap:anywhere}
.sd-mode span{font-size:12px;color:var(--orca-muted-foreground);font-weight:400}
.sd-mode:hover{border-color:var(--orca-primary)}
.sd-mode:disabled{opacity:.7;cursor:default}
.sd-mode[aria-checked=true]{background:var(--orca-background);color:var(--orca-foreground);font-weight:600;box-shadow:inset 0 0 0 1px var(--orca-border),inset 0 -2px 0 var(--orca-primary)}
.sd-mode:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.sd-section{display:flex;flex-direction:column;gap:8px}
.sd-field{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:12px;color:var(--orca-muted-foreground)}
.sd-field input,.sd-field textarea{box-sizing:border-box;width:100%;min-height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-size:13px}
.sd-field textarea{min-height:96px;padding:6px 8px;resize:vertical;font-family:ui-monospace,monospace;font-size:12px;line-height:1.5}
.sd-field input:focus-visible,.sd-field textarea:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.sd-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.sd-agent{display:flex;align-items:center;gap:6px;color:var(--orca-foreground)}
.sd-agent select{flex:1;min-width:0}
.sd-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;border:1px solid var(--orca-border);border-radius:10px;overflow:hidden}
.sd-step{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:32px;box-sizing:border-box;padding:4px 10px;font-size:13px}
.sd-step+.sd-step{border-top:1px solid var(--orca-border)}
.sd-step-name{font-weight:500}
.sd-step.sd-step-setup{flex-direction:column;align-items:stretch;gap:6px;padding:8px 10px}
.sd-step-head{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:24px}
.sd-fields.sd-step-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
.sd-why{font-size:12px;color:var(--orca-destructive);overflow-wrap:anywhere}
.sd-toast{position:fixed;right:16px;bottom:16px;max-width:min(440px,calc(100vw - 32px));z-index:60;display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 10px 10px 14px;border-radius:10px;border:1px solid var(--orca-border);background:var(--orca-card);color:var(--orca-foreground);font-size:13px;line-height:1.45}
.sd-toast-text{flex:1 1 200px;min-width:0;overflow-wrap:anywhere}
@media (max-width:479px){
.a-dialog.sd-dialog{margin-top:8px;max-height:calc(100vh - 16px)}
.sd-body{padding:12px 16px 16px}
.sd-fields{grid-template-columns:minmax(0,1fr)}
}
`;
// src/host/plugin-ui/start/model.ts
const EMPTY_DRAFT = {
	mode: null,
	pipeline: null,
	steps: {},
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
/** Another pipeline: the steps and setups belonged to the old one. */
function pickPipeline(draft, pipeline) {
	return {
		...draft,
		pipeline,
		steps: {},
		setups: {}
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
/** Model and effort of a step typed for the run. */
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
function startView(input, texts) {
	const { target, draft, last, lists } = input;
	const modes = ["pipeline", "single"];
	const mode = draft.mode ?? "pipeline";
	const pipeline = pipelineView(lists.pipelines, draft.pipeline ?? last?.pipeline ?? null, target, draft);
	const worktree = draft.worktree ?? last?.worktree ?? true;
	const session = sessionView(input, texts);
	const checkFor = mode === "pipeline" && pipeline.kind === "ok" ? pipeline.chosen.name : null;
	const checks = checkView(input, checkFor, pipeline.kind === "ok" && pipeline.steps.some((step) => step.on === true && step.kind === "build"), texts);
	const lock = mode === "pipeline" ? pipelineLock(pipeline, checks, texts) : sessionLock(session, lists, texts);
	const view = {
		modes,
		mode,
		pipeline,
		worktree,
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
	if (chosen === void 0) throw new Error("start model: start.pipelines answered no pipeline, though a project without one answers an error; a bug in src/host/plugin-worker/start-handlers.ts, report it");
	return {
		kind: "ok",
		names: answer.pipelines.map((pipeline) => pipeline.name),
		chosen,
		agents: answer.agents,
		steps: stepRows(chosen, answer.agents, target, draft)
	};
}
/**
* The steps of the pipeline, then its fix step. A built entry starts without the build steps, any
* other with every step; what the user typed stands over the step's own model and effort.
*/
function stepRows({ usable }, agents, target, draft) {
	if (usable === null) return [];
	const offers = agents.kind === "agents" ? agents.agents : [];
	const row = (step, on) => ({
		...setupRow$1(step, offers, draft.setups[step.id]),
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
	const templates = templatesOf(settings, texts);
	const offered = (key) => templates.find((template) => template.key === key);
	const template = offered(draft.template) ?? offered(last?.template) ?? templates[0];
	return {
		agents,
		model,
		effort,
		settingsFault: faultOf(input),
		templatesFailure: failureOf(lists.settings),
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
	const agents = answer.agents.agents.map((offer) => offer.agent);
	const chosen = wanted.find((agent) => typeof agent === "string" && agents.includes(agent)) ?? agents[0];
	return chosen === void 0 ? { kind: "none" } : {
		kind: "ok",
		agents,
		chosen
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
function checkView({ checks }, pipeline, builds, texts) {
	if (pipeline === null) return { kind: "none" };
	if (checks === null || checks.pipeline !== pipeline) return { kind: "checking" };
	const { answer } = checks;
	if (answer.kind === "error") return answer;
	const conditions = [...pipelineConditions(pipeline, answer.pipeline, texts), ...answer.items.map(({ id, obstacle }) => itemCondition(id, obstacle, builds, texts))];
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
function itemCondition(id, obstacle, builds, texts) {
	if (obstacle === null) return builds ? null : notBuiltYet(id, texts);
	const label = texts.compose.cannotRun(id);
	if (builds) return {
		label,
		reason: obstacleText(obstacle, texts)
	};
	if (obstacle.kind !== "delivery" || obstacle.delivery === "built") return null;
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
	if (pipeline.kind === "error") return t.lockPipelinesFailed;
	const { steps } = pipeline;
	if (steps.length > 0 && !steps.some((step) => step.on === true)) return t.lockNoStep;
	const loose = effortWithoutModel$1(steps);
	if (loose !== null) return t.lockStepEffort(loose);
	switch (checks.kind) {
		case "none":
		case "checking": return t.lockChecking;
		case "error": return t.lockChecksFailed;
		case "list": return checks.missing.length === 0 ? null : t.lockMissing(checks.missing.length);
	}
}
function sessionLock({ agents, model, effort, prompt }, lists, texts) {
	const t = texts.start;
	if (agents.kind === "loading") return t.lockAgentsLoading;
	if (agents.kind === "error") return t.lockAgentsFailed;
	if (agents.kind === "none") return t.lockNoAgent;
	if (effort.trim() !== "" && model.trim() === "") return t.lockEffort;
	if (prompt.trim() === "") return lists.settings === null ? t.lockSettingsLoading : t.lockPrompt;
	return null;
}
/** What "Start" sends; called only without a lock, which vouches for the pipeline or the agent. */
function callOf({ id }, view) {
	const { mode, pipeline, agents, worktree } = view;
	if (mode === "single") {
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
			setups: pipeline.chosen.usable === null ? {} : changedSetups([...pipeline.chosen.usable.steps, ...pipeline.chosen.usable.fix === null ? [] : [pipeline.chosen.usable.fix]], pipeline.steps)
		}
	};
}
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
		const node = keyed$1(button("sd-mode", () => act.mode(mode), el("strong", "", s.modes[mode]), el("span", "", s.modeHint[mode])), `mode:${mode}`);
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
function toggle(key, label, hint, on, change) {
	const box = document.createElement("input");
	box.type = "checkbox";
	box.checked = on;
	box.dataset.key = key;
	box.addEventListener("change", () => change(box.checked));
	return el("div", "sd-section", el("label", "a-switch", box, label), el("span", "a-hint", hint));
}
function worktreeSwitch(view, act) {
	const s = texts.start;
	return toggle("worktree", s.worktree, s.worktreeHint[view.mode], view.worktree, act.worktree);
}
/** The box "Pipeline", the switches and the start conditions. */
function pipelineSection(view, act) {
	return [
		pipelineBox(view.pipeline, act),
		worktreeSwitch(view, act),
		el("div", "sd-section", el("span", "a-eyebrow", texts.start.checksTitle), checksPart(view.checks))
	];
}
function pipelineBox(pipeline, act) {
	const s = texts.start;
	const head = el("div", "a-card-head", el("span", "a-eyebrow", s.pipelineTitle));
	const box = (...body) => el("section", "a-card", head, el("div", "a-card-body", ...body));
	if (pipeline.kind === "loading") return box(loadingNote(s.pipelinesLoading));
	if (pipeline.kind === "error") return box(failureNote(s.pipelinesFailed, pipeline.cause));
	const select = document.createElement("select");
	select.className = "a-select";
	select.setAttribute("aria-label", s.pipelineLabel);
	for (const name of pipeline.names) select.append(new Option(name, name));
	select.value = pipeline.chosen.name;
	select.addEventListener("change", () => act.pipeline(select.value));
	return box(keyed$1(select, "pipeline"), ...stepsOf(pipeline.chosen, pipeline.steps, act), installedLine(pipeline.agents));
}
/** Who coordinates the pipeline, then each step with its switch, model and effort. */
function stepsOf({ usable }, rows, act) {
	const s = texts.start;
	if (usable === null) return [el("span", "a-hint", s.unusable)];
	const coordinator = el("ul", "sd-steps", pickLine(s.coordinator, usable.coordinator));
	coordinator.setAttribute("aria-label", s.coordinator);
	const steps = el("ol", "sd-steps", ...rows.map((row) => stepLine(row, act)));
	steps.setAttribute("aria-label", s.stepsLabel);
	return [
		coordinator,
		steps,
		el("span", "a-hint", s.stepsHint)
	];
}
function pickLine(name, pick) {
	return el("li", "sd-step", agentLogo(pick.agent), el("span", "sd-step-name", name), el("span", "", texts.agentName(pick.agent)), el("span", "a-tag", texts.start.setup(pick.model, pick.effort)));
}
/** A step: its switch (none for the fix step), its agent, and model and effort for this run. */
function stepLine(row, act) {
	const s = texts.start;
	return el("li", "sd-step sd-step-setup", el("div", "sd-step-head", row.on === null ? el("span", "sd-step-name", s.fixStep(row.id)) : stepSwitch(row.id, row.on, act), agentLogo(row.agent), el("span", "", texts.agentName(row.agent))), setupFields(row, (setup) => act.setup(row.id, setup)));
}
function stepSwitch(id, on, act) {
	const box = document.createElement("input");
	box.type = "checkbox";
	box.checked = on;
	box.dataset.key = `step:${id}`;
	box.setAttribute("aria-label", texts.start.stepOn(id));
	box.addEventListener("change", () => act.step(id, box.checked));
	return el("label", "a-switch sd-step-name", box, id);
}
function installedLine(agents) {
	const s = texts.start;
	if (agents.kind === "error") return el("span", "sd-why", `${s.agentsFailed}: ${agents.cause}`);
	const tags = agents.agents.length === 0 ? [el("span", "a-hint", s.noneInstalled)] : agents.agents.map(({ agent }) => el("span", "a-tag", texts.agentName(agent)));
	return el("div", "a-tags", el("span", "a-hint", s.installed), ...tags);
}
function checksPart(checks) {
	const s = texts.start;
	switch (checks.kind) {
		case "none":
		case "checking": return loadingNote(s.checking);
		case "error": return failureNote(s.checksFailed, checks.cause);
		case "list": {
			if (checks.missing.length === 0) return el("span", "a-hint", s.allMet(checks.met));
			const rows = checks.missing.map(({ label, reason }) => {
				const mark = el("span", "a-pre-mark bad", "✕");
				mark.setAttribute("role", "img");
				mark.setAttribute("aria-label", texts.compose.preMissing);
				return el("div", "a-pre", mark, el("div", "a-pre-text", el("span", "", label), el("span", "a-pre-why", reason)));
			});
			const met = checks.met === 0 ? [] : [el("span", "a-hint", s.met(checks.met))];
			return el("div", "sd-section", ...rows, ...met);
		}
	}
}
/** Agent, model and effort, the template and the prompt of a single session, and the switch. */
function singleSection(view, act) {
	const s = texts.start;
	return [
		...[...view.settingsFault === null ? [] : [failureNote(s.settingsFailed, view.settingsFault)], ...view.templatesFailure === null ? [] : [failureNote(s.templatesFailed, view.templatesFailure)]],
		agentPart(view, act),
		templatePart(view, act),
		promptPart(view, act),
		worktreeSwitch(view, act)
	];
}
function agentPart(view, act) {
	const s = texts.start;
	const { agents } = view;
	switch (agents.kind) {
		case "loading": return loadingNote(s.pipelinesLoading);
		case "error": return failureNote(s.agentsFailed, agents.cause);
		case "none": return failureNote(s.lockNoAgent, s.noAgent);
		case "ok": {
			const select = document.createElement("select");
			select.className = "a-select";
			for (const agent of agents.agents) select.append(new Option(texts.agentName(agent), agent));
			select.value = agents.chosen;
			select.addEventListener("change", () => act.agent(select.value));
			return el("div", "sd-fields", el("label", "sd-field", el("span", "", s.agentLabel), el("span", "sd-agent", agentLogo(agents.chosen), keyed$1(select, "agent"))), textField("model", s.modelLabel, view.model, act), textField("effort", s.effortLabel, view.effort, act));
		}
	}
}
function textField(field, label, value, act) {
	const input = document.createElement("input");
	input.type = "text";
	input.value = value;
	input.placeholder = texts.start.agentDefault;
	input.spellcheck = false;
	input.addEventListener("input", () => act.typed(field, input.value));
	return el("label", "sd-field", el("span", "", label), keyed$1(input, field));
}
function templatePart(view, act) {
	const s = texts.start;
	if (view.templates.length === 0) return el("div", "sd-field", el("span", "", s.templateLabel), el("span", "a-hint", s.noTemplates));
	const select = document.createElement("select");
	select.className = "a-select";
	for (const { key, label } of view.templates) select.append(new Option(label, key));
	if (view.template !== null) select.value = view.template;
	select.addEventListener("change", () => act.template(select.value));
	return el("label", "sd-field", el("span", "", s.templateLabel), keyed$1(select, "template"));
}
function promptPart(view, act) {
	const s = texts.start;
	const area = document.createElement("textarea");
	area.value = view.prompt;
	area.spellcheck = false;
	area.addEventListener("input", () => act.typed("prompt", area.value));
	return el("label", "sd-field", el("span", "", s.promptLabel), keyed$1(area, "prompt"), el("span", "a-hint", s.promptHint));
}
// src/host/plugin-ui/start/dialog.ts
/** A start creates a worktree, tasks and an agent: more than Orca's 30 s. */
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
		const answer = await frame.plugin.request(method, input);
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
	ask(startRequests.startPipelines, host.project).then((pipelines) => settle({ pipelines }));
	ask(startRequests.startSettings, {
		...host.project,
		item: target.id
	}).then((settings) => settle({ settings }));
}
/** Asks `runs.check` for the pipeline the view names, once per pipeline. */
function recheck(d) {
	const pipeline = viewOf(d).checkFor;
	if (pipeline === null || pipeline === d.asked) return;
	d.asked = pipeline;
	ask(runsRequests.runsCheck, {
		...d.host.project,
		items: [d.target.id],
		pipeline
	}).then((answer) => {
		if (d.asked !== pipeline) return;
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
		const answer = await frame.plugin.request(method, {
			...project,
			...call.request
		}, { timeoutMs: START_TIMEOUT_MS });
		switch (answer.kind) {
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
	} catch {
		return failed(texts.start.requestFailed);
	}
}
async function start$1(d) {
	const { start: call, choice } = viewOf(d);
	if (call === null || d.busy) return;
	d.busy = true;
	d.failure = null;
	draw();
	const sent = await send(d.host.project, call);
	d.busy = false;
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
async function startOverride(d) {
	if (d.busy) return;
	d.busy = true;
	d.failure = null;
	draw();
	const cause = await launchOperator(d.host.project, "override");
	d.busy = false;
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
	pipeline: (pipeline) => change(d, pickPipeline(d.draft, pipeline)),
	step: (id, on) => change(d, pickStep(d.draft, id, on)),
	setup: (id, setup) => change(d, typeSetup(d.draft, id, setup)),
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
		d.failure = null;
		foot(d);
	}
});
/** Updates the foot after a key in a field, which keeps its caret. */
function foot(d) {
	const view = viewOf(d);
	const text = scrim.querySelector(".a-foot-text");
	const go = scrim.querySelector("[data-key=\"start\"]");
	if (text === null || go === null) throw new Error("start dialog: no foot to update; a bug in src/host/plugin-ui/start/dialog.ts, report it");
	text.textContent = view.lock ?? "";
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
	return el("div", "a-dlg-head", el("div", "sd-sub", title, el("span", "sd-target", `${d.target.id} · ${d.target.title}`)), x);
}
function startActions(d, view, act) {
	const { override, stage } = texts.start;
	const action = (key, text, press) => {
		const node = button("sd-mode", press, el("strong", "", text.label), el("span", "", text.hint));
		node.dataset.key = key;
		node.disabled = d.busy;
		return node;
	};
	return el("div", "sd-actions", modeSwitch(view, act, d.busy), el("div", "sd-modes", action("override", override, () => void startOverride(d)), action("stage", stage, () => showStages(d))));
}
function dialogNode(d) {
	const s = texts.start;
	const view = viewOf(d);
	const act = actions(d);
	const section = view.mode === "pipeline" ? pipelineSection(view, act) : singleSection(view, act);
	const body = el("div", "sd-body", startActions(d, view, act), ...section);
	const alert = [];
	if (d.failure !== null) {
		const box = el("div", "a-dlg-alert", el("strong", "", s.errorTitle), el("span", "a-error-text", d.failure));
		box.setAttribute("role", "alert");
		alert.push(box);
	}
	const label = s.go[view.mode];
	const go = button("a-btn", () => void start$1(d), ...d.busy ? [el("span", "a-spin"), s.starting] : [label]);
	go.dataset.key = "start";
	go.disabled = view.start === null || d.busy;
	if (d.busy) go.setAttribute("aria-busy", "true");
	const cancel = button("a-btn ghost", () => close(d), s.cancel);
	cancel.dataset.key = "cancel";
	cancel.disabled = d.busy;
	const footText = el("span", "a-foot-text", view.lock ?? "");
	footText.setAttribute("role", "status");
	const dialog = el("div", "a-dialog sd-dialog", head(d), body, ...alert, el("div", "a-dlg-foot", footText, cancel, go));
	dialog.setAttribute("role", "dialog");
	dialog.tabIndex = -1;
	dialog.setAttribute("aria-modal", "true");
	dialog.setAttribute("aria-labelledby", "sd-title");
	return dialog;
}
/** Rebuilds the dialog; focus, caret and scroll go over to the new nodes by `data-key`. */
function draw() {
	if (open === null) return;
	const active = document.activeElement;
	const key = active instanceof HTMLElement && scrim.contains(active) ? active.dataset.key : void 0;
	const caret = active instanceof HTMLInputElement && active.type === "text" || active instanceof HTMLTextAreaElement ? [active.selectionStart, active.selectionEnd] : null;
	const top = scrim.querySelector(".sd-body")?.scrollTop ?? 0;
	scrim.replaceChildren(dialogNode(open));
	if (!scrim.isConnected) document.body.append(scrim);
	const body = scrim.querySelector(".sd-body");
	if (body !== null) body.scrollTop = top;
	const target = [...scrim.querySelectorAll("[data-key]")].find((node) => node.dataset.key === key && !(node instanceof HTMLButtonElement && node.disabled)) ?? scrim.querySelector("[data-key=\"close\"]:enabled") ?? scrim.querySelector(".a-dialog");
	if (target === null) throw new Error("start dialog: no dialog to focus; report a bug in src/host/plugin-ui/start/dialog.ts");
	target.focus();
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
	const focusable = [...scrim.querySelectorAll("button,select,input,textarea,[tabindex]")].filter((node) => node.tabIndex >= 0 && !node.matches(":disabled"));
	const first = focusable[0];
	const last = focusable.at(-1);
	if (first === void 0 || last === void 0) return;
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
/* Every scrollbar takes Orca's theme colors, so it is dark in a dark theme. */
html { scrollbar-color: var(--orca-border) transparent; }
/* Page heads stay low: the editor gives its height to the content. */
:root { --t-page-top: 6px; --t-page-side: 28px; --t-head-row: 28px; --t-head-bottom: 6px; --t-page-gap: 10px; }
@media (max-width: 899px) { :root { --t-page-side: 16px; } }
body {
  background: var(--orca-background);
  color: var(--orca-foreground);
  font: 13px/1.45 system-ui, sans-serif;
}
.t-root { height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
.t-root > * { flex: 1; min-height: 0; }
button { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--orca-ring); outline-offset: -2px; }

.t-center { display: flex; align-items: center; justify-content: center; padding: 24px; overflow-y: auto; }
.t-work-state .t-center { flex: 1; }
.t-loading { color: var(--orca-muted-foreground); font-size: 14px; }
.t-message { max-width: 460px; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
.t-title { margin: 0; font-size: 18px; font-weight: 600; }
.t-text { margin: 0; font-size: 14px; line-height: 1.5; }
.t-cause { font-family: ui-monospace, monospace; font-size: 12px; overflow-wrap: anywhere; }
.t-muted { color: var(--orca-muted-foreground); }
.t-danger { color: var(--orca-destructive); }
.t-button {
  min-height: 28px; padding: 4px 12px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--orca-border); background: var(--orca-card);
}
.t-button:hover { background: var(--orca-muted); }
.t-button:disabled { cursor: progress; opacity: .7; }
.t-button-main {
  min-height: 40px; padding: 8px 20px; font-size: 15px; font-weight: 600; border-color: transparent;
  background: var(--orca-primary); color: var(--orca-primary-foreground, var(--orca-background));
}
.t-button-main:hover { background: var(--orca-primary); opacity: .9; }
.t-button:focus-visible { outline: 2px solid var(--orca-ring); outline-offset: 2px; }
.t-inline-error {
  display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 8px;
  border: 1px solid var(--orca-destructive);
}
.t-inline-error[hidden] { display: none; }

.t-pages { display: flex; flex-direction: column; }
.t-page { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.t-page[hidden] { display: none; }
.t-page > * { flex: 1; min-height: 0; }
.t-head {
  flex: none; display: grid; grid-template-columns: minmax(0, 1fr) 26rem; align-items: center;
  gap: 4px 12px; padding: 3px var(--t-page-side); border-bottom: 1px solid var(--orca-border);
}
.t-breadcrumbs { display: grid; grid-template-columns: 24px minmax(0, 1fr); align-items: center; gap: 4px; }
.t-path { display: flex; align-items: center; gap: 4px; min-width: 0; height: 24px; }
.t-path-sep { flex: none; color: var(--orca-muted-foreground); }
.t-back, .t-crumb { border: 0; border-radius: 6px; background: transparent; padding: 0; }
.t-back { width: 24px; height: 24px; cursor: pointer; }
.t-back:disabled { visibility: hidden; }
.t-crumb { min-width: 0; line-height: 24px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.t-crumb[aria-current="page"] { font-weight: 600; }
button.t-crumb { cursor: pointer; min-width: min(24px, 100%); }
.t-back:hover, button.t-crumb:hover { background: var(--orca-muted); }
.t-views {
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px;
  padding: 2px; border-radius: 8px; background: var(--orca-muted);
}
.t-view {
  border: 0; background: transparent; box-sizing: border-box; height: 22px; min-width: 0; padding: 0 2px;
  border-radius: 6px; font-size: 12px; color: var(--orca-muted-foreground); cursor: pointer;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.t-view:hover { color: var(--orca-foreground); }
.t-view:focus-visible { outline: 2px solid var(--orca-ring); outline-offset: -2px; }
.t-view[aria-selected="true"] { background: var(--orca-background); color: var(--orca-foreground); font-weight: 600; }
@media (max-width: 749px) {
  .t-head { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 479px) {
  .t-head { padding-inline: 8px; }
  .t-views { grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(0, 1.3fr); }
  .t-view { font-size: 11px; }
}
`;
// src/host/plugin-ui/editor.ts
const root = element("div", "t-root");
document.head.append(element("style", "", editorStyle + MAP_CSS + REQUIREMENTS_CSS + RUNS_CSS + START_CSS + PIPELINES_CSS + SETTINGS_CSS + COMBO_CSS));
document.body.append(root);
listenForCompose();
listenForStart();
/** What the editor remembers; null until a content view read the project's stored state. */
let memory = null;
window.addEventListener("pagehide", () => void memory?.flush());
/** Null while another view shows. */
let shownContent = null;
/**
* How long the editor stays blank before it shows that it loads. Orca drops the frame whenever
* its tab leaves the front, and a new frame shows its content within a few hundred milliseconds:
* a loading view for that short a time only flickers.
*/
const LOADING_DELAY_MS = 300;
/** The loading view that waits to show; null once another view showed. */
let loadingSoon = null;
showLoading();
await start();
/** Shows the work of the editor's project; an empty marker file takes the workspace it is first seen in. */
async function start() {
	let folder;
	try {
		folder = await markerFolder(frame, texts.notInEditor);
	} catch (error) {
		show(errorView(texts.markerErrorTitle, messageOf(error), texts.markerErrorNext(editorMarker)));
		return;
	}
	let opened;
	try {
		opened = await projectOfMarker(frame, folder);
	} catch {
		const cause = texts.map.requestFailed;
		show(errorView(texts.requestErrorTitle, cause, texts.requestErrorNext));
		return;
	}
	let close = showProject(opened.request);
	followFocus(frame, opened, seen, (project) => {
		close();
		memory?.flush();
		memory = null;
		showLoading();
		close = showProject(project);
	});
}
/** Shows the work of one project and follows every change of its work store until closed. */
function showProject(project) {
	const closed = new AbortController();
	let reading = Promise.resolve();
	const reload = () => {
		const next = reading.then(() => showWork(project, closed.signal, reload));
		reading = next.catch((error) => console.error(error));
		return next;
	};
	const stop = followWork(frame, project, reload, seen);
	return () => {
		closed.abort();
		stop();
	};
}
/**
* Asks the worker for the work list and shows it; content on show takes it in place. Once
* `closed`, another project shows and the answer is dropped.
*/
async function showWork(project, closed, reload) {
	if (closed.aborted) return;
	let answer;
	try {
		answer = await frame.plugin.request(requests.workList, project);
	} catch (error) {
		if (closed.aborted) return;
		show(errorView(texts.requestErrorTitle, messageOf(error), texts.requestErrorNext));
		return;
	}
	if (closed.aborted) return;
	if (answer.kind === "no-workspace") {
		const { cause, next } = workspaceMessage(answer.problem);
		show(errorView(texts.workspaceErrorTitle, cause, next));
		return;
	}
	if (answer.kind === "not-set-up") {
		if (root.querySelector(".t-setup") === null) show(setupView(project));
		return;
	}
	if (shownContent?.workKind === answer.kind && shownContent.refreshable === answer.refreshable) {
		shownContent.update(answer);
		return;
	}
	const { view, content } = await contentView(answer, project, reload);
	if (closed.aborted) {
		content?.close();
		return;
	}
	show(view);
	shownContent = content;
}
/** Clears the view and shows the loading view unless another view comes within the delay. */
function showLoading() {
	show(element("div", "t-center"));
	loadingSoon = setTimeout(() => show(loadingView()), LOADING_DELAY_MS);
}
function show(view) {
	if (loadingSoon !== null) clearTimeout(loadingSoon);
	loadingSoon = null;
	shownContent?.close();
	shownContent = null;
	root.replaceChildren(view);
}
function loadingView() {
	const view = element("div", "t-center");
	view.setAttribute("role", "status");
	view.append(element("div", "t-loading", texts.loading));
	return view;
}
function emptyView(workDir, project) {
	const action = element("button", "t-button", texts.openContext(contextFile));
	const failure = element("div", "t-inline-error");
	failure.setAttribute("role", "alert");
	failure.hidden = true;
	action.addEventListener("click", () => void openContext(project, action, failure));
	const message = element("div", "t-message");
	message.append(element("h2", "t-title", texts.emptyTitle), element("p", "t-text", texts.emptyDescription(workDir, contextFile)), action, failure);
	return centered(message);
}
async function openContext(project, action, failure) {
	action.disabled = true;
	action.textContent = texts.openingContext(contextFile);
	failure.hidden = true;
	let cause;
	try {
		cause = causeOf(await frame.plugin.request(requests.contextOpen, project));
	} catch (error) {
		cause = messageOf(error);
	}
	action.disabled = false;
	action.textContent = texts.openContext(contextFile);
	if (cause === null) return;
	failure.replaceChildren(element("strong", "", texts.openContextFailed(contextFile)), element("span", "", cause));
	failure.hidden = false;
}
/** Why Orca did not open the ProjectContext file, with the next step where the editor knows it. */
function causeOf(answer) {
	switch (answer.kind) {
		case "opened": return null;
		case "error": return answer.cause;
		case "no-workspace": {
			const { cause, next } = workspaceMessage(answer.problem);
			return `${cause} ${next}`;
		}
	}
}
/** The only view of a project without settings: one action starts the guided setup. */
function setupView(project) {
	const t = texts.setUp;
	const action = element("button", "t-button t-button-main", t.action);
	const status = element("p", "t-text t-muted");
	status.setAttribute("role", "status");
	const failure = element("div", "t-inline-error");
	failure.setAttribute("role", "alert");
	failure.hidden = true;
	action.addEventListener("click", async () => {
		action.disabled = true;
		failure.hidden = true;
		status.textContent = t.starting;
		const cause = await launchOperator(project, "setup");
		action.disabled = false;
		if (cause === null) {
			status.textContent = t.started;
			return;
		}
		status.textContent = "";
		failure.replaceChildren(element("strong", "", t.failed), element("span", "", cause));
		failure.hidden = false;
	});
	const message = element("div", "t-message t-setup");
	message.append(element("h2", "t-title", t.title), element("p", "t-text", t.intro), element("p", "t-text", t.steps), action, status, failure);
	return centered(message);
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
async function contentView(work, project, reload) {
	await memory?.flush();
	const stored = await storedState(project);
	if (stored.kind === "unavailable") return {
		view: stored.view,
		content: null
	};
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
		map: element("div", "t-page"),
		list: element("div", "t-page"),
		runs: element("div", "t-page"),
		pipelines: element("div", "t-page"),
		settings: element("div", "t-page")
	};
	const { page } = stored.state;
	let shown = page === "map" || page === "list" ? startPage(page, window.innerWidth) : page;
	const head = createEditorHead(work.kind === "content" ? work.project : project.project?.split(/[/\\]/).filter(Boolean).at(-1) ?? texts.map.kinds.project, shown, (page) => turn(page));
	const showShown = () => {
		for (const page of editorPages) pages[page].hidden = page !== shown;
	};
	let runs = null;
	let pipelines = null;
	const settings = mountSettings(pages.settings, project);
	const reveal = (page) => {
		shown = page;
		showShown();
		head.turn(page);
		kept.remember({ page });
		kept.flush();
	};
	const turn = (page) => {
		if (page === shown) return;
		reveal(page);
		if (page === "runs") runs?.enter();
		if (page === "pipelines") pipelines?.reload();
		if (page === "settings") settings.reload();
	};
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
		showStages: () => turn("settings")
	};
	const start = (target, opener) => openStart(starts, target, opener);
	const map = work.kind !== "content" ? null : mountMap(pages.map, {
		project,
		name: work.project,
		items: work.items,
		todos: work.todos,
		settings: stored.settings,
		reload: work.refreshable === true ? reload : null,
		showPath: head.updateMapPath,
		start,
		composeRun: (items) => {
			turn("runs");
			runs?.compose(items);
		}
	});
	const list = work.kind !== "content" ? null : requirementsPage(project, work, {
		memory: kept.state().list,
		keep: (list) => kept.remember({ list }),
		start
	});
	if (list !== null) pages.list.append(list.view);
	const refreshFailure = element("span", "k-fail");
	refreshFailure.setAttribute("role", "alert");
	const refresh = work.refreshable === true && work.kind !== "content" ? el("div", "k-actions", ...refreshControls(reload, stored.settings.refreshSeconds, (refreshSeconds) => saveMapControls({
		project,
		settings: {
			...stored.settings,
			refreshSeconds
		},
		fail: refreshFailure
	}), refreshFailure), refreshFailure) : null;
	let drawnState;
	const drawWorkState = (answer) => {
		const state = JSON.stringify(answer);
		if (state === drawnState) return;
		drawnState = state;
		for (const page of ["map", "list"]) {
			const wrapper = element("div", "a-page t-work-state");
			if (page === "map" && refresh !== null) wrapper.append(refresh);
			wrapper.append(answer.kind === "empty" ? answer.workDir === null ? centered(el("div", "t-message", element("h2", "t-title", texts.emptyTitle), element("p", "t-text", texts.map.trackerEmpty))) : emptyView(answer.workDir, project) : errorView(texts.storeErrorTitle, answer.cause, answer.refreshable === true ? texts.map.trackerErrorNext : texts.storeErrorNext));
			pages[page].replaceChildren(wrapper);
		}
	};
	if (work.kind !== "content") drawWorkState(work);
	runs = mountRuns(pages.runs, {
		project,
		run: kept.state().run,
		choose: (run) => kept.remember({ run }),
		compose: {
			last: () => kept.state().lastStart,
			keep: (lastStart) => kept.remember({ lastStart }),
			draft: () => kept.state().composing,
			keepDraft: (composing) => kept.remember({ composing })
		}
	});
	pipelines = mountPipelines(pages.pipelines, project);
	const mountedPipelines = pipelines;
	showShown();
	if (shown === "runs") runs.enter();
	if (shown === "settings") settings.reload();
	const view = element("div", "t-pages");
	view.append(head.view, failure, ...editorPages.map((page) => pages[page]));
	const mounted = runs;
	return {
		view,
		content: {
			workKind: work.kind,
			refreshable: work.refreshable,
			update: (answer) => {
				if (answer.kind === "content") {
					head.updateProject(answer.project);
					map?.update(answer.project, answer.items, answer.todos);
					list?.update(answer);
				} else drawWorkState(answer);
				mounted.reload();
				if (shown === "pipelines") mountedPipelines.reload();
				if (shown === "settings") settings.reload();
			},
			close: () => {
				map?.close();
				mounted.close();
				settings.close();
			}
		}
	};
}
/**
* The map settings and the editor's state stored for the project, with why an entry is unusable
* and gives way to the first start; or why there is nothing to open with.
*/
async function storedState(project) {
	let method = requests.mapSettings;
	let map;
	let editor;
	try {
		map = await frame.plugin.request(method, project);
		method = editorStateRequests.editorState;
		editor = await frame.plugin.request(method, project);
	} catch {
		const cause = texts.map.requestFailed;
		return {
			kind: "unavailable",
			view: errorView(texts.requestErrorTitle, cause, texts.requestErrorNext)
		};
	}
	for (const answer of [map, editor]) {
		if (answer.kind !== "no-workspace") continue;
		const { cause, next } = workspaceMessage(answer.problem);
		return {
			kind: "unavailable",
			view: errorView(texts.workspaceErrorTitle, cause, next)
		};
	}
	return {
		kind: "stored",
		settings: map.kind === "settings" ? map.settings : DEFAULT_MAP_SETTINGS,
		state: editor.kind === "state" && editor.state !== null ? editor.state : FIRST_EDITOR_STATE,
		broken: [map, editor].flatMap((answer) => answer.kind === "error" ? [answer.cause] : [])
	};
}
/** Hands the state to the worker; why it was not kept, null when it was. */
async function saveState(project, state) {
	const method = editorStateRequests.editorSaveState;
	try {
		const answer = await frame.plugin.request(method, {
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
