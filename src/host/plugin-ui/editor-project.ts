// Which project the editor shows and how it follows that project's work store. Without DOM, so
// the tests drive it with a fake host through its transport.
import {
  events,
  type ProjectFocused,
  type ProjectRequest,
  requests,
  WATCH_RENEWAL_MS,
  type WorkChanged,
  type WorkWatch,
} from "../ui-facade.contract/index.ts";
import type { Transport } from "./frame.ts";
import { paced, rest } from "./paced.ts";

/** How long the editor rests after taking in a change before it takes in the next. */
const REFRESH_REST_MS = 2_000;
/** How long a new focus must hold before the editor takes it as the workspace it is seen in. */
const FOCUS_SETTLE_MS = 1_000;

/** The project an editor shows; `request` is what each of its requests names. */
export type EditorProject =
  | { marker: "folder"; request: ProjectRequest }
  | {
      marker: "empty";
      request: ProjectRequest;
      /** The workspace the folder came from; null while the host focuses none. */
      workspace: string | null;
    };

/** The project folder the marker file holds, null for an empty one. */
export async function markerFolder(
  transport: Transport,
  notInEditor: string,
): Promise<string | null> {
  if (transport.readMarker === undefined) throw new Error(notInEditor);
  const text = (await transport.readMarker()).trim();
  return text === "" ? null : text;
}

/**
 * The project of an editor on a marker file holding `folder`. An empty file means the project of
 * the focused workspace, which the editor asks for once and then names in each request: the focus
 * moves on while the host keeps the editor.
 */
export async function projectOfMarker(
  transport: Transport,
  folder: string | null,
): Promise<EditorProject> {
  if (folder !== null)
    return { marker: "folder", request: { project: folder } };
  return focusedProject(transport);
}

async function focusedProject(
  transport: Transport,
): Promise<Extract<EditorProject, { marker: "empty" }>> {
  const answer = (await transport.request(
    requests.projectFocused,
    {},
  )) as ProjectFocused;
  return answer.kind === "focused"
    ? {
        marker: "empty",
        request: { project: answer.project },
        workspace: answer.workspace,
      }
    : { marker: "empty", request: { project: null }, workspace: null };
}

/**
 * Corrects the project of an editor on an empty marker file while it opens. Right after a switch
 * The host may still name the workspace left behind, so an editor that is on screen while the host focuses
 * another workspace shows that workspace's project, and `moved` hears it. Once a focus held
 * `FOCUS_SETTLE_MS` while the editor was on screen, the editor keeps its project: a later focus
 * is the user working elsewhere, and a hidden frame may still count as on screen.
 */
export function followFocus(
  transport: Transport,
  opened: EditorProject,
  seen: () => Promise<void>,
  moved: (project: ProjectRequest) => void,
): void {
  if (opened.marker === "folder") return;
  const own = opened;
  let focus = own.workspace;
  let settled = false;
  const check = paced(
    async () => {
      if (settled) return;
      await rest(FOCUS_SETTLE_MS);
      // The user may have left: only the workspace the editor is still seen in is its own.
      await seen();
      if (focus === own.workspace) {
        settle();
        return;
      }
      let next: typeof own;
      try {
        next = await focusedProject(transport);
      } catch (error) {
        // The editor keeps its project; the next change of the focus asks again.
        console.error(`${requests.projectFocused} failed: ${reasonOf(error)}`);
        return;
      }
      if (next.workspace === null) return;
      settle();
      if (next.request.project !== own.request.project) moved(next.request);
    },
    0,
    seen,
  );
  const focusChanges = transport.onWorkspace((workspace) => {
    focus = workspace;
    check.ask();
  });
  // Disposing stops new checks; the flag also ends a check that is already queued or waiting.
  function settle(): void {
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
export function followWork(
  transport: Transport,
  project: ProjectRequest,
  refresh: () => Promise<void>,
  seen: () => Promise<void>,
): () => void {
  let stopped = false;
  // The watch of the last renewal, null when the worker could not watch; undefined before it.
  let watch: string | null | undefined;
  let failed = false;
  /** Whether changes may have passed unheard since the renewal before. */
  const renew = async (): Promise<boolean> => {
    let answer: WorkWatch;
    try {
      answer = (await transport.request(
        requests.workWatch,
        project,
      )) as WorkWatch;
    } catch (error) {
      // The views keep what they show; the next renewal asks again.
      console.error(`${requests.workWatch} failed: ${reasonOf(error)}`);
      failed = true;
      return false;
    }
    const before = watch;
    watch = answer.kind === "watching" ? answer.watchId : null;
    const missed = failed || (before !== undefined && before !== watch);
    failed = false;
    return missed;
  };
  const changes = paced(
    async () => {
      // A vanished store folder ends the watch; renewing now resumes it once the folder is back.
      if (!stopped) await renew();
      if (!stopped) await refresh();
    },
    REFRESH_REST_MS,
    seen,
  );
  const heard = transport.on(events.workChanged, (payload) => {
    if ((payload as WorkChanged).project === project.project) changes.ask();
  });
  changes.now();
  const renewal = setInterval(
    () =>
      void renew().then((missed) => {
        if (missed) changes.ask();
      }),
    WATCH_RENEWAL_MS,
  );
  return () => {
    stopped = true;
    heard.dispose();
    clearInterval(renewal);
  };
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
