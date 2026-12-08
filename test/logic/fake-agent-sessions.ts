import {
  type AgentSessions,
  type SessionLaunch,
  SessionNewsLost,
  type SessionState,
} from "../../src/logic/agent-sessions.contract/index.ts";
import { RunnerError } from "../../src/logic/runner.contract/index.ts";

/**
 * Agent sessions in memory, driven by the test: it acts as a session (`as`), and makes a session
 * end its turn, block, or end, each with news for a waiter, or drops that news (`dropNews`).
 */
export class FakeAgentSessions implements AgentSessions {
  readonly launches: SessionLaunch[] = [];
  readonly prompts: { session: string; text: string }[] = [];
  private readonly sessionStates = new Map<string, SessionState>();
  private own: string | null = null;
  private waiters: { wake: () => void; lose: (error: Error) => void }[] = [];

  ownSession(): string {
    if (this.own === null) {
      throw new RunnerError("no_runner_session", "fake: no own session");
    }
    return this.own;
  }

  async createWorktree({ item, base }: { item: string; base: string }) {
    return { path: `/worktrees/${item}`, branch: `run/${item}-from-${base}` };
  }

  async startSession(launch: SessionLaunch): Promise<string> {
    this.launches.push(launch);
    const session = `session_${this.launches.length}`;
    this.sessionStates.set(session, { kind: "working" });
    return session;
  }

  async prompt(session: string, text: string): Promise<void> {
    this.prompts.push({ session, text });
    this.sessionStates.set(session, { kind: "working" });
  }

  async states(sessions: string[]): Promise<Map<string, SessionState>> {
    return new Map(
      sessions.map((session) => [
        session,
        this.sessionStates.get(session) ?? {
          kind: "ended",
          reason: "unknown session",
        },
      ]),
    );
  }

  waitForNews(_sessions: string[], timeoutMs: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, timeoutMs);
      this.waiters.push({
        wake: () => {
          clearTimeout(timer);
          resolve();
        },
        lose: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
    });
  }

  /** Runs `act` as the session, the way oxo runs inside an agent's session. */
  async as<T>(session: string, act: () => Promise<T>): Promise<T> {
    const before = this.own;
    this.own = session;
    try {
      return await act();
    } finally {
      this.own = before;
    }
  }

  endTurn(session: string, turn: number): void {
    this.change(session, { kind: "idle", turn });
  }

  block(session: string, turn: number, reason: string): void {
    this.change(session, { kind: "blocked", turn, reason });
  }

  end(session: string, reason: string): void {
    this.change(session, { kind: "ended", reason });
  }

  /** Changes the session's state without news, then fails every wait as a restarted runner does. */
  dropNews(session: string, state: SessionState): void {
    this.sessionStates.set(session, state);
    const waiters = this.waiters;
    this.waiters = [];
    for (const waiter of waiters)
      waiter.lose(new SessionNewsLost("fake: runner restarted"));
  }

  private change(session: string, state: SessionState): void {
    this.sessionStates.set(session, state);
    const waiters = this.waiters;
    this.waiters = [];
    for (const waiter of waiters) waiter.wake();
  }
}
