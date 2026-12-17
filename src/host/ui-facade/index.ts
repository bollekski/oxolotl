// The UI facade (ui-facade.contract): every request and event of the views, answered from the
// host contracts and the project's services alone, so any host that carries the views can serve it.
import { ScaleError } from "../../logic/scale.contract/index.ts";
import type { SessionObservation } from "../../logic/session-observation.contract/index.ts";
import { StagesError } from "../../logic/stages.contract/index.ts";
import {
  events,
  type HostCapabilities,
  type ProjectServices,
  type RunStatus,
  requests,
  type UiFacade,
  type ViewHost,
  type WorkChanged,
} from "../ui-facade.contract/index.ts";
import { handleCompanionRequests } from "./companion.ts";
import type { UiContext } from "./context.ts";
import { handleEvolution } from "./evolution.ts";
import { handleRequests } from "./handlers.ts";
import { handleMap } from "./map-handlers.ts";
import { handlePipelineRequests } from "./pipelines-handlers.ts";
import { handleProjectSettings } from "./project-settings.ts";
import { handleRequirementRequests } from "./requirements-handlers.ts";
import { readRunIndex } from "./run.ts";
import { createRunnerCache } from "./runner-reads.ts";
import { handleRunRequests } from "./runs-handlers.ts";
import { createSessionTracker } from "./sessions.ts";
import { handleSkillRequests } from "./skills.ts";
import { handleStartRequests } from "./start-handlers.ts";
import { absentStatus, createRunStatus } from "./status.ts";

export { BrokenMapSettingsError, readMapSettings } from "./map-settings.ts";
export { readRunIndex } from "./run.ts";
export { createRunStatus, type RunIndexOf } from "./status.ts";

/** Collects a burst of agents' state changes into one event, within the host's budget of posts. */
const AGENT_STATE_POST_MS = 250;

type Answer = (input: unknown) => Promise<unknown>;

export function createUiFacade(
  host: ViewHost,
  services: ProjectServices,
): UiFacade {
  const answers = new Map<string, Answer>();
  const ui: UiContext = {
    workspaces: host.workspaces,
    uiState: host.uiState,
    userSettings: host.userSettings,
    agentSettings: host.agentSettings,
    navigation: host.navigation,
    status: host.status,
    post: (event, payload) => host.post(event, payload),
    log: (message) => host.log(message),
    readLog: () => host.readLog(),
    handle(name, answer) {
      if (answers.has(name))
        throw new Error(
          `the UI facade answers ${name} twice; register each request once`,
        );
      answers.set(name, answer);
    },
  };
  postAgentStateChanges(ui, services);
  const sessions = createSessionTracker(ui, services.observation);
  handleAll(ui, services, sessions);
  ui.handle(requests.hostCapabilities, async () => capabilitiesOf(host));
  return {
    requests: [...answers.keys()],
    async answer(name, input) {
      const answer = answers.get(name);
      if (answer === undefined)
        throw new Error(
          `the UI facade answers no request ${name}; send one of ${[...answers.keys()].join(", ")}`,
        );
      return answer(input);
    },
    sweepSessions: () => sessions.sweep(),
    status: statusOf(host, services.observation),
  };
}

function capabilitiesOf(host: ViewHost): HostCapabilities {
  return { navigation: host.navigation !== null, status: host.status !== null };
}

/** The host's status over the runs the views started; nothing on a host without one. */
function statusOf(host: ViewHost, observation: SessionObservation): RunStatus {
  if (host.status === null) return absentStatus;
  return createRunStatus(
    {
      workspaces: host.workspaces,
      observation,
      runIndexOf: (projectDir) => readRunIndex(host.uiState, projectDir),
      log: (message) => host.log(message),
    },
    host.status,
  );
}

function postAgentStateChanges(
  ui: UiContext,
  { observation }: ProjectServices,
): void {
  let pending: ReturnType<typeof setTimeout> | undefined;
  observation.onStateChange(() => {
    if (pending !== undefined) return;
    pending = setTimeout(() => {
      pending = undefined;
      ui.post(events.agentStateChanged, {});
    }, AGENT_STATE_POST_MS).unref();
  });
}

function handleAll(
  ui: UiContext,
  services: ProjectServices,
  sessions: ReturnType<typeof createSessionTracker>,
): void {
  const { agents } = services;
  const unreadable = services.unreadable.bind(services);
  const runnerOf = services.runnerOf.bind(services);
  const pipelinesOf = services.pipelinesOf.bind(services);
  const runsOf = services.runsOf.bind(services);
  const recordedRunsOf = services.recordedRunsOf.bind(services);
  const runnerCache = createRunnerCache(runnerOf);
  handleRequests(ui, {
    read: async (projectDir) => {
      const work = await services.workList(projectDir);
      if (work.kind === "error") ui.log(`${requests.workList}: ${work.cause}`);
      return work;
    },
    watch: services.watches((project) =>
      ui.post(events.workChanged, { project } satisfies WorkChanged),
    ),
    locationOf: services.locationOf.bind(services),
    unreadable,
  });
  ui.handle(requests.pluginLog, () => ui.readLog());
  handleRequirementRequests(ui, {
    project: services.requirementsOf.bind(services),
    runner: runnerOf,
    unreadable,
    now: services.now.bind(services),
  });
  handleMap(ui, {
    focusOf: services.focusOf.bind(services),
    itemsOf: async (projectDir) => (await services.workOf(projectDir)).status(),
    runsOf,
    recordedRunsOf,
    unreadable,
    sessions,
    agentsChanged: runnerCache.agentsChanged,
    observation: services.observation,
    activity: services.activity,
  });
  handleSkillRequests(ui, services.skills);
  handleRunRequests(ui, {
    runSettings: services.runSettings,
    actionsOf: services.actionsOf.bind(services),
    skills: services.skills,
    runsOf,
    recordedRunsOf,
    runnerOf,
    agents,
    runnerReadsOf: runnerCache.readsOf,
    unmetInRun: services.unmetInRun.bind(services),
    isRunBranchMerged: services.isRunBranchMerged.bind(services),
    workOf: services.workOf.bind(services),
    pipelinesOf,
    unreadable,
  });
  handleStartRequests(ui, {
    skills: services.skills,
    pipelinesOf,
    runnerOf,
    agents,
    runsOf,
    sessionsOf: services.sessionsOf.bind(services),
    unreadable,
    sessions,
  });
  handleCompanionRequests(ui, {
    runnerOf,
    companionPrompt: services.companionPrompt.bind(services),
  });
  handlePipelineRequests(ui, { pipelinesOf, runnerOf, agents, unreadable });
  handleEvolution(ui, services);
  handleProjectSettings(ui, {
    runSettings: services.runSettings,
    read: services.settingsOf.bind(services),
    runnerOf,
    agents,
    unreadable: (error) =>
      unreadable(error) ||
      error instanceof ScaleError ||
      error instanceof StagesError,
    skills: services.skills,
    cli: services.cli.bind(services),
  });
}
