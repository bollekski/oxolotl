// The single sessions the dialog "Start" launched, per project in the UI state, so a
// restarted worker still knows them. A session runs while the session observation lists its
// terminal in the workspace it started in; every start and end posts `sessions.changed`.
import {
  type SessionObservation,
  SessionObservationError,
} from "../../logic/session-observation.contract/index.ts";
import {
  isHostRefusal,
  type SingleSession,
  sessionsChanged,
} from "../ui-facade.contract/index.ts";
import type { JsonValue } from "../ui-state.contract/index.ts";
import type { UiContext } from "./context.ts";
import { entryName, updateEntry } from "./storage.ts";

/** The most ended sessions a project keeps, the newest. */
const MAX_ENDED = 50;

/** A session as the UI state keeps it: where it works, and when its terminal was seen to be gone. */
export type SessionRecord = SingleSession & {
  /** The folder of the workspace it works in. */
  folder: string;
  ended: string | null;
};

export type SessionTracker = {
  /** Keeps a session that just started; a failing UI state only goes to the plugin's log. */
  record(
    projectDir: string,
    session: Omit<SessionRecord, "ended">,
  ): Promise<void>;
  /** The project's sessions whose terminal is listed, oldest first; ends the ones listed no more. */
  running(projectDir: string): Promise<SessionRecord[]>;
  /** Asks `running` for every project with a session that may run; never rejects. */
  sweep(): Promise<void>;
};

/** The stored sessions under a key are no list of sessions. */
export class BrokenSessionsError extends Error {
  constructor(place: string, key: string, stored: JsonValue) {
    super(
      `${place} holds no list of sessions under "${key}": ${JSON.stringify(stored)}. The next session started here starts it anew.`,
    );
    this.name = "BrokenSessionsError";
  }
}

/** The entry of the UI state that holds a project's single sessions. */
const sessionsEntry = "sessions";

export function createSessionTracker(
  ui: UiContext,
  observation: Pick<SessionObservation, "terminals">,
  now: () => Date = () => new Date(),
): SessionTracker {
  /** The projects whose sessions may still run; `sweep` asks for them. */
  const watched = new Set<string>();

  async function record(
    projectDir: string,
    session: Omit<SessionRecord, "ended">,
  ): Promise<void> {
    const key = entryName(projectDir, sessionsEntry);
    try {
      await updateEntry(ui.uiState, projectDir, sessionsEntry, (stored) => {
        const kept = recordsOf(stored);
        if (kept === null)
          ui.log(
            new BrokenSessionsError(ui.uiState.place, key, stored).message,
          );
        return keepNewest([...(kept ?? []), { ...session, ended: null }]);
      });
      watched.add(projectDir);
    } catch (error) {
      ui.log(
        `the session of ${session.item} started in ${session.terminal}, but ${ui.uiState.place} did not keep it under "${key}": ${messageOf(error)}`,
      );
    }
    ui.post(sessionsChanged, { project: projectDir });
  }

  async function running(projectDir: string): Promise<SessionRecord[]> {
    const key = entryName(projectDir, sessionsEntry);
    const stored = await ui.uiState.get(projectDir, sessionsEntry);
    const records = recordsOf(stored);
    if (records === null)
      throw new BrokenSessionsError(ui.uiState.place, key, stored);
    const open = records.filter((session) => session.ended === null);
    if (open.length === 0) {
      watched.delete(projectDir);
      return [];
    }
    watched.add(projectDir);
    const { listed, closed } = await sortByTerminal(ui, observation, open);
    if (closed.size > 0) await end(projectDir, closed);
    return listed;
  }

  async function end(projectDir: string, closed: Set<string>): Promise<void> {
    const ended = now().toISOString();
    await updateEntry(ui.uiState, projectDir, sessionsEntry, (stored) => {
      const records = recordsOf(stored);
      // An entry broken since it was read keeps what it holds.
      if (records === null) return stored;
      return keepNewest(
        records.map((session) =>
          session.ended === null && closed.has(session.terminal)
            ? { ...session, ended }
            : session,
        ),
      );
    });
    ui.post(sessionsChanged, { project: projectDir });
  }

  async function sweep(): Promise<void> {
    for (const projectDir of watched) {
      try {
        await running(projectDir);
      } catch (error) {
        ui.log(
          `the single sessions of ${projectDir} were not checked: ${messageOf(error)}`,
        );
      }
    }
  }

  return { record, running, sweep };
}

/**
 * The sessions whose terminal is listed, and the terminals listed no more. Several workspaces may
 * share a folder, so a terminal is gone once none of them lists it. A folder the host lists no
 * workspace for may come back, and a cut list proves no terminal closed.
 */
async function sortByTerminal(
  ui: UiContext,
  observation: Pick<SessionObservation, "terminals">,
  sessions: SessionRecord[],
): Promise<{ listed: SessionRecord[]; closed: Set<string> }> {
  const workspaces = await ui.workspaces.list();
  const folders = new Set(sessions.map((session) => session.folder));
  const lists = await Promise.all(
    workspaces
      .filter((workspace) => folders.has(workspace.path))
      .map(async ({ id, path }) => ({
        path,
        ...(await observation.terminals(id)),
      })),
  );
  const listed: SessionRecord[] = [];
  const closed = new Set<string>();
  for (const session of sessions) {
    const here = lists.filter((list) => list.path === session.folder);
    if (here.length === 0) continue;
    if (
      here.some(
        (list) => list.truncated || list.terminals.includes(session.terminal),
      )
    )
      listed.push(session);
    else closed.add(session.terminal);
  }
  return { listed, closed };
}

/** The records without the oldest of the ended ones beyond `MAX_ENDED`; running ones all stay. */
function keepNewest(records: SessionRecord[]): SessionRecord[] {
  const ended = records.filter((session) => session.ended !== null);
  const dropped = new Set(
    ended.slice(0, Math.max(0, ended.length - MAX_ENDED)),
  );
  return records.filter((session) => !dropped.has(session));
}

/** The records of a stored entry, none for a missing one; null for any other shape. */
function recordsOf(stored: JsonValue): SessionRecord[] | null {
  if (stored === null) return [];
  if (!Array.isArray(stored)) return null;
  const records = stored.map(recordOf);
  return records.every((record) => record !== null) ? records : null;
}

function recordOf(entry: JsonValue): SessionRecord | null {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry))
    return null;
  const { terminal, item, agent, model, effort, started, folder, ended } =
    entry;
  if (
    typeof terminal !== "string" ||
    typeof item !== "string" ||
    typeof agent !== "string" ||
    (model !== null && typeof model !== "string") ||
    (effort !== null && typeof effort !== "string") ||
    typeof started !== "string" ||
    typeof folder !== "string" ||
    (ended !== null && typeof ended !== "string")
  )
    return null;
  return { terminal, item, agent, model, effort, started, folder, ended };
}

function messageOf(error: unknown): string {
  if (
    error instanceof BrokenSessionsError ||
    error instanceof SessionObservationError ||
    isHostRefusal(error)
  )
    return error.message;
  return error instanceof Error
    ? (error.stack ?? error.message)
    : String(error);
}
