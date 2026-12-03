// What the map hears live (harvested from the predecessor's map): the workers of runs and the agents
// of the workspace from `work.live` and the single sessions from `sessions.list`, asked again after
// Orca reports an agent's state, the worker reports a move of an agent, a single session of this
// project that started or ended, or a change of its work store, and the page shows again.
import {
  events,
  type LiveWork,
  type ProjectRequest,
  requests,
  type SessionsList,
  sessionsChanged,
  startRequests,
  type TerminalFocus,
} from "../../plugin-worker.contract/index.ts";
import { frame, texts } from "../frame.ts";
import { paced } from "../paced.ts";
import { seen } from "../sight.ts";
import { readLiveWork, readSessions } from "./live-model.ts";

/** How long the map rests after an answer; agents report their states far more often. */
const LIVE_REST_MS = 2_000;

type Failed = { kind: "failed"; cause: string };

/** The last answer of `work.live`: null until the first one came. */
type LiveAnswer = LiveWork | Failed | null;

/** The last answer of `sessions.list`: null until the first one came. */
type SessionsAnswer = SessionsList | Failed | null;

export type MapLive = {
  /** The last answer. */
  current: () => LiveAnswer;
  sessions: () => SessionsAnswer;
  /** Hears and asks nothing from now on. */
  stop: () => void;
};

/** Brings the terminal to the front in Orca; why it did not, or null when it did. */
export async function focusTerminal(terminal: string): Promise<string | null> {
  let answer: TerminalFocus;
  try {
    answer = (await frame.plugin.request(requests.terminalFocus, {
      terminal,
    })) as TerminalFocus;
  } catch {
    return texts.map.requestFailed;
  }
  switch (answer.kind) {
    case "focused":
      return null;
    case "not-focused":
      return texts.map.node.terminalNotFocused;
    case "error":
      return answer.cause;
  }
}

/**
 * Asks `work.live` and `sessions.list` for `project` and again after changes, at most once per
 * rest and only while the editor is on screen; `changed` hears each new pair of answers.
 */
export function followLive(
  project: ProjectRequest,
  changed: () => void,
): MapLive {
  let current: LiveAnswer = null;
  let sessions: SessionsAnswer = null;
  let stopped = false;
  async function ask<Answer>(
    method: string,
    read: (answer: unknown) => Answer | null,
  ): Promise<Answer | Failed> {
    try {
      return (
        read(await frame.plugin.request(method, project)) ?? {
          kind: "failed",
          cause: texts.map.unknownAnswer(method),
        }
      );
    } catch {
      return {
        kind: "failed",
        cause: texts.map.requestFailed,
      };
    }
  }
  const reloads = paced(
    async () => {
      if (stopped) return;
      [current, sessions] = await Promise.all([
        ask(requests.workLive, readLiveWork),
        ask(startRequests.sessionsList, readSessions),
      ]);
      if (!stopped) changed();
    },
    LIVE_REST_MS,
    seen,
  );
  const heard = () => reloads.ask();
  /** The worker tells every editor about every project. */
  const heardOfProject = (payload: unknown) => {
    if ((payload as { project: string }).project === project.project) heard();
  };
  const subscriptions = [
    frame.on("agent.status.changed", heard),
    frame.plugin.on(events.focusChanged, heard),
    frame.plugin.on(sessionsChanged, heardOfProject),
    // A run that advances changes its items, and its new tasks bring new workers.
    frame.plugin.on(events.workChanged, heardOfProject),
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
    },
  };
}
