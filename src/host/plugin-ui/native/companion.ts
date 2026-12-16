import {
  type CompanionLaunched,
  companionRequests,
  requests,
} from "../../ui-facade.contract/index.ts";
import {
  chosenSession,
  type WatchableSession,
  watchableSessions,
} from "../companion/model.ts";
import { readLiveWork } from "../map/live-model.ts";
import { settingFaultText } from "../setting-fault.ts";
import type { Texts } from "../texts/index.ts";
import { workspaceCause } from "./list.ts";

type Facade = { request(name: string, input: object): Promise<unknown> };
type Sessions =
  | { kind: "loading" }
  | { kind: "error"; cause: string }
  | { kind: "sessions"; rows: WatchableSession[] };
type Outcome =
  | { kind: "idle" | "starting" }
  | { kind: "started" | "failed"; message: string };

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

/** Keep the choice across failed reads and the last launch result across successful ones. */
export class CompanionPage {
  sessions: Sessions = { kind: "loading" };
  outcome: Outcome = { kind: "idle" };
  private choice: string | null = null;
  private reading = false;
  private readonly facade: Facade;
  private readonly x: Texts;

  constructor(facade: Facade, x: Texts) {
    this.facade = facade;
    this.x = x;
  }

  get selected() {
    return this.sessions.kind === "sessions"
      ? chosenSession(this.sessions.rows, this.choice)
      : null;
  }

  choose(terminal: string) {
    if (this.outcome.kind === "starting") return;
    this.choice = terminal;
    this.outcome = { kind: "idle" };
  }

  async read() {
    if (this.reading) return;
    this.reading = true;
    try {
      const answer = await this.facade.request(requests.workLive, {
        project: null,
      });
      const live = readLiveWork(answer);
      if (live === null)
        throw new Error(this.x.map.unknownAnswer(requests.workLive));
      if (live.kind === "no-workspace")
        throw new Error(workspaceCause(live.problem, this.x));
      if (live.agents.kind === "error") throw new Error(live.agents.cause);
      this.sessions = {
        kind: "sessions",
        rows: watchableSessions(live.agents.agents),
      };
      this.choice = this.selected?.terminal ?? null;
    } catch (error) {
      this.sessions = { kind: "error", cause: message(error) };
    } finally {
      this.reading = false;
    }
  }

  async start() {
    const session = this.selected;
    if (session === null || this.outcome.kind === "starting") return;
    this.outcome = { kind: "starting" };
    const t = this.x.companion;
    try {
      const answer = (await this.facade.request(companionRequests.launch, {
        project: null,
        session: session.terminal,
      })) as CompanionLaunched;
      switch (answer.kind) {
        case "launched": {
          const title = session.title ?? this.x.map.agents.untitled;
          this.outcome = {
            kind: "started",
            message: (answer.beside ? t.startedBeside : t.startedInTab)(title),
          };
          return;
        }
        case "session-ended":
          this.outcome = {
            kind: "failed",
            message: `${t.sessionEnded} ${t.sessionEndedNext}`,
          };
          return;
        case "setting":
          this.outcome = {
            kind: "failed",
            message: settingFaultText(answer.fault, this.x),
          };
          return;
        case "no-workspace":
          throw new Error(workspaceCause(answer.problem, this.x));
        case "error":
          throw new Error(answer.cause);
        default:
          throw new Error(this.x.map.unknownAnswer(companionRequests.launch));
      }
    } catch (error) {
      this.outcome = {
        kind: "failed",
        message: `${message(error)} ${t.launchNext}`,
      };
    }
  }
}
