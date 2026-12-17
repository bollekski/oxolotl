// The editor shows the work of the project named by the marker file.
import { editorMarker } from "../../cross-cutting/product.model/index.ts";
import {
  DEFAULT_MAP_SETTINGS,
  type EditorPage,
  type EditorState,
  type EditorStateAnswer,
  type EditorStateSaved,
  editorStateRequests,
  FIRST_EDITOR_STATE,
  type MapSettingsAnswer,
  type ProjectRequest,
  requests,
  type WorkList,
} from "../ui-facade.contract/index.ts";
import { BOARD_CSS } from "./board/css.ts";
import { mountBoard } from "./board/page.ts";
import { COMPANION_CSS } from "./companion/css.ts";
import { mountCompanion } from "./companion/page.ts";
import { createEditorHead } from "./editor-head.ts";
import { createEditorMemory, type EditorMemory } from "./editor-memory.ts";
import { editorLocation, initialEditorPage } from "./editor-navigation.ts";
import {
  type EditorProject,
  followFocus,
  followWork,
  markerFolder,
  projectOfMarker,
} from "./editor-project.ts";
import { el, element } from "./element.ts";
import { messageOf, texts, transport } from "./frame.ts";
import { refreshControls, saveMapControls } from "./map/controls.ts";
import { MAP_CSS } from "./map/css.ts";
import { mountMap } from "./map/map.ts";
import { PIPELINES_CSS } from "./pipelines/page.ts";
import { REQUIREMENTS_CSS } from "./requirements/css.ts";
import { requirementsPage } from "./requirements/page.ts";
import { RUNS_CSS } from "./runs/css.ts";
import { type MountedRuns, mountRuns } from "./runs/page.ts";
import {
  mountSettings,
  SETTINGS_CSS,
  type SettingsSection,
} from "./settings/page.ts";
import { SKILL_CONSENT_CSS } from "./settings/skill-consent.ts";
import { COMBO_CSS } from "./setup-fields.ts";
import { seen } from "./sight.ts";
import { START_CSS } from "./start/css.ts";
import { listenForStart, openStart, type StartHost } from "./start/dialog.ts";
import type { StartTarget } from "./start/model.ts";
import { editorStyle } from "./style.ts";
import {
  emptyWork,
  loadingWork,
  noWorkItems,
  unreadableWork,
} from "./work-state.ts";
import { workspaceMessage } from "./workspace-message.ts";

void transport.followFontSize(document.documentElement.style);
const root = element("div", "t-root");
document.head.append(
  element(
    "style",
    "",
    transport.theme +
      editorStyle +
      MAP_CSS +
      BOARD_CSS +
      REQUIREMENTS_CSS +
      RUNS_CSS +
      START_CSS +
      PIPELINES_CSS +
      SETTINGS_CSS +
      COMPANION_CSS +
      SKILL_CONSENT_CSS +
      COMBO_CSS,
  ),
);
document.body.append(root);
listenForStart();

/** What the editor remembers; null until a content view read the project's stored state. */
let memory: EditorMemory | null = null;
// The host removes the frame of a tab that is no longer active, which would drop a waiting save.
window.addEventListener("pagehide", () => void memory?.flush());

await start();

/** Shows the work of the editor's project; an empty marker file takes the workspace it is first seen in. */
async function start(): Promise<void> {
  let folder: string | null;
  try {
    folder = await markerFolder(transport, texts.notInEditor);
  } catch (error) {
    root.replaceChildren(
      errorView(
        texts.markerErrorTitle,
        messageOf(error),
        texts.markerErrorNext(editorMarker),
      ),
    );
    return;
  }
  const loadingFixture = folder === "@fixture:loading";
  let opened: EditorProject;
  try {
    opened = await projectOfMarker(transport, loadingFixture ? null : folder);
  } catch {
    const cause = texts.map.requestFailed;
    root.replaceChildren(
      errorView(texts.requestErrorTitle, cause, texts.requestErrorNext),
    );
    return;
  }
  let close = showProject(opened.request, loadingFixture);
  followFocus(transport, opened, seen, (project) => {
    close();
    // The memory saves under the project it came from before the next one takes its place.
    void memory?.flush();
    memory = null;
    close = showProject(project, loadingFixture);
  });
}

function showProject(
  project: ProjectRequest,
  loadingFixture: boolean,
): () => void {
  const closed = new AbortController();
  let stop = () => {};
  void mountProject(project, closed.signal, loadingFixture)
    .then((close) => {
      if (closed.signal.aborted) close();
      else stop = close;
    })
    .catch((error: unknown) => console.error(error));
  return () => {
    closed.abort();
    stop();
  };
}

async function mountProject(
  project: ProjectRequest,
  closed: AbortSignal,
  loadingFixture: boolean,
): Promise<() => void> {
  const stored = await storedState(project);
  if (closed.aborted) return () => {};

  let reading = Promise.resolve();
  const reload = (): Promise<void> => {
    const next = reading.then(async () => {
      if (closed.aborted) return;
      const work = await readWork(project);
      if (!closed.aborted) mounted.update(work);
    });
    reading = next.catch((error: unknown) => console.error(error));
    return next;
  };
  // Only the fixture marker in the fixture project holds the loading state open.
  const held =
    loadingFixture &&
    project.project?.split(/[/\\]/).filter(Boolean).slice(-3).join("/") ===
      "test/fixtures/page-loading";
  const mounted = mountProjectPages(project, stored, reload, held);
  root.replaceChildren(mounted.view);
  const stop = held ? () => {} : followWork(transport, project, reload, seen);
  return () => {
    stop();
    mounted.close();
  };
}

async function readWork(project: ProjectRequest): Promise<WorkView> {
  let answer: WorkList;
  try {
    answer = (await transport.request(requests.workList, project)) as WorkList;
  } catch (error) {
    return { kind: "error", cause: messageOf(error) };
  }
  return answer;
}

function errorView(title: string, cause: string, next: string): HTMLElement {
  const message = element("div", "t-message");
  message.setAttribute("role", "alert");
  message.append(
    element("h2", "t-title t-danger", title),
    element("p", "t-text t-cause", cause),
    element("p", "t-text t-muted", next),
  );
  return centered(message);
}

function centered(content: HTMLElement): HTMLElement {
  const view = element("div", "t-center");
  view.append(content);
  return view;
}

/**
 * The project editor keeps its pages mounted while the work list updates. The map and list show
 * the work store's empty or error state when needed, and the settings tab remains available.
 */
function mountProjectPages(
  project: ProjectRequest,
  stored: Awaited<ReturnType<typeof storedState>>,
  reload: () => Promise<void>,
  loadingFixture: boolean,
) {
  const failure = element("div", "t-banner");
  failure.setAttribute("role", "alert");
  const report = (message: string | null) => {
    failure.textContent = message ?? "";
    failure.hidden = message === null;
  };
  report(
    stored.broken.length === 0
      ? null
      : stored.broken.map(texts.memory.loadFailed).join(" "),
  );
  const kept = createEditorMemory(
    stored.state,
    (state) => saveState(project, state),
    (reason) =>
      report(reason === null ? null : texts.memory.saveFailed(reason)),
  );
  memory = kept;

  const pages = {
    workState: element("div", "t-page"),
    map: element("div", "t-page"),
    board: element("div", "t-page"),
    list: element("div", "t-page"),
    runs: element("div", "t-page"),
    settings: element("div", "t-page"),
    companion: element("div", "t-page"),
  };
  let shown = initialEditorPage(
    stored.savedPage,
    window.innerWidth,
    transport.identity,
  );
  const initial = editorLocation(shown);
  let work: WorkView | null = null;
  const projectName =
    project.project?.split(/[/\\]/).filter(Boolean).at(-1) ??
    texts.map.kinds.project;
  const view = element("div", "t-pages");
  const head = createEditorHead(
    projectName,
    shown,
    (page) => {
      if (page === "settings") openSettings(null);
      else turn(page);
    },
    project,
  );
  const showShown = () => {
    const destination = editorLocation(shown);
    const visible =
      pages[
        destination.page === "work"
          ? work?.kind === "content"
            ? destination.view
            : "workState"
          : destination.page
      ];
    for (const page of Object.values(pages)) page.hidden = page !== visible;
  };
  const companion = mountCompanion(pages.companion, project);
  // The loading fixture keeps every page in its loading state.
  const enterCompanion = () => {
    if (!loadingFixture) companion.enter();
  };
  let runs: MountedRuns | null = null;
  const enterRuns = () => {
    if (!loadingFixture) runs?.enter();
  };
  const settings = mountSettings(
    pages.settings,
    project,
    initial.page === "settings" ? initial.section : null,
    rememberSettingsPage,
  );

  function rememberSettingsPage(section: SettingsSection | null): void {
    const page = section === "pipelines" ? "pipelines" : "settings";
    if (page !== shown) reveal(page);
  }

  function openSettings(section: SettingsSection | null): void {
    const entering = editorLocation(shown).page !== "settings";
    settings.select(section);
    rememberSettingsPage(section);
    if (entering && !loadingFixture) void settings.reload();
  }
  function reveal(page: EditorPage): void {
    shown = page;
    showShown();
    head.turn(page);
    kept.remember({ page });
    // Only typing needs to rest before a save; a turn is saved at once.
    void kept.flush();
  }
  function turn(page: "map" | "list" | "board" | "runs" | "companion"): void {
    if (page === shown) return;
    reveal(page);
    if (page === "board") board?.enter();
    if (page === "runs") enterRuns();
    if (page === "companion") enterCompanion();
  }
  const starts: StartHost = {
    project,
    memory: {
      last: () => kept.state().startChoice,
      keep: (startChoice) => kept.remember({ startChoice }),
    },
    showRun: (runId) => {
      if (shown !== "runs") reveal("runs");
      runs?.show(runId);
    },
    showStages: () => openSettings("stages"),
  };
  const start = (target: StartTarget, opener: HTMLElement) =>
    openStart(starts, target, opener);
  let board: ReturnType<typeof mountBoard> | null = null;
  let map: ReturnType<typeof mountMap> | null = null;
  let list: ReturnType<typeof requirementsPage> | null = null;
  // The host may recreate the editor briefly on a tab switch. Keep the head ready and
  // show the skeleton only if the read outlasts that brief interval.
  const loading = setTimeout(() => pages.workState.append(loadingWork()), 300);
  head.showWorkViews(false);

  function mountWork(answer: Extract<WorkView, { kind: "content" }>): void {
    head.updateProject(answer.project);
    board = mountBoard(pages.board, project, answer, reload, start);

    map = mountMap(pages.map, {
      project,
      name: answer.project,
      items: answer.items,
      todos: answer.todos,
      settings: stored.settings,
      reload: answer.refreshable === true ? reload : null,
      showPath: head.updateMapPath,
      onLive: (live) => board?.live(live),
      showWaitingCount: head.updateWaitingCount,
      start,
      composeRun: (items) => {
        turn("runs");
        runs?.compose(items);
      },
    });
    list = requirementsPage(project, answer, {
      memory: kept.state().list,
      keep: (list) => kept.remember({ list }),
      start,
    });
    pages.list.append(list.view);
  }

  function closeWork(): void {
    board?.close();
    board = null;
    map?.close();
    map = null;
    list = null;
    pages.map.replaceChildren();
    pages.list.replaceChildren();
    head.updateMapPath([{ label: projectName }], null);
    head.updateWaitingCount(null);
  }

  function drawWorkState(answer: Exclude<WorkView, { kind: "content" }>): void {
    const wrapper = element("div", "a-page t-work-state");
    if ("refreshable" in answer && answer.refreshable === true) {
      const failure = element("span", "k-fail");
      failure.setAttribute("role", "alert");
      wrapper.append(
        el(
          "div",
          "k-actions",
          ...refreshControls(
            reload,
            stored.settings.refreshSeconds,
            (refreshSeconds) =>
              saveMapControls({
                project,
                settings: { ...stored.settings, refreshSeconds },
                fail: failure,
              }),
            failure,
          ),
          failure,
        ),
      );
    }
    wrapper.append(workStateView(answer));
    pages.workState.replaceChildren(wrapper);
  }

  function workStateView(
    answer: Exclude<WorkView, { kind: "content" }>,
  ): HTMLElement {
    switch (answer.kind) {
      case "error":
        return unreadableWork(answer.cause, reload);
      case "not-set-up":
        return emptyWork(project);
      case "empty":
        return noWorkItems(answer.workDir, project);
      case "no-workspace": {
        const { cause, next } = workspaceMessage(answer.problem);
        return errorView(texts.workspaceErrorTitle, cause, next);
      }
    }
  }

  function updateWork(answer: WorkView): void {
    clearTimeout(loading);
    const previous = work;
    const previousBoard = board;
    work = answer;
    if (answer.kind === "content") {
      if (
        previous?.kind === "content" &&
        answer.refreshable === previous.refreshable
      ) {
        head.updateProject(answer.project);
        map?.update(answer.project, answer.items, answer.todos);
        list?.update(answer);
        board?.update(answer);
      } else {
        closeWork();
        mountWork(answer);
      }
    } else {
      if (previous?.kind === "content") closeWork();
      if (JSON.stringify(previous) !== JSON.stringify(answer))
        drawWorkState(answer);
    }
    head.showWorkViews(answer.kind === "content");
    showShown();
    // A new board reads its data out of sight as well, so that turning to it shows it at once.
    if (board !== previousBoard) board?.enter();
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
      keepDraft: (composing) => kept.remember({ composing }),
    },
  });
  showShown();
  if (shown === "runs") enterRuns();
  else if (!loadingFixture) runs.refreshCount();
  if (shown === "companion") enterCompanion();
  if (!pages.settings.hidden && !loadingFixture) void settings.reload();
  view.append(head.view, head.feedback, failure, ...Object.values(pages));
  const mounted = runs;
  return {
    view,
    update(answer: WorkView): void {
      updateWork(answer);
      if (pages.runs.hidden) mounted.refreshCount();
      else mounted.reload();
      if (!pages.settings.hidden && !loadingFixture) void settings.reload();
    },
    close(): void {
      clearTimeout(loading);
      head.close();
      closeWork();
      mounted.close();
      settings.close();
      companion.close();
    },
  };
}

/** Reads the saved view and controls independently of the work store. */
async function storedState(project: ProjectRequest) {
  const broken: string[] = [];
  const map = await readStored<MapSettingsAnswer>(
    requests.mapSettings,
    project,
    broken,
  );
  const editor = await readStored<EditorStateAnswer>(
    editorStateRequests.editorState,
    project,
    broken,
  );
  const saved = editor?.kind === "state" ? editor.state : null;
  return {
    settings: map?.kind === "settings" ? map.settings : DEFAULT_MAP_SETTINGS,
    state: saved ?? FIRST_EDITOR_STATE,
    savedPage: saved?.page ?? null,
    broken,
  };
}

async function readStored<T extends MapSettingsAnswer | EditorStateAnswer>(
  method: string,
  project: ProjectRequest,
  broken: string[],
): Promise<T | null> {
  try {
    const answer = (await transport.request(method, project)) as T;
    if (answer.kind === "error") broken.push(answer.cause);
    return answer;
  } catch (error) {
    broken.push(`${method}: ${messageOf(error)}`);
    return null;
  }
}

/** Hands the state to the worker; why it was not kept, null when it was. */
async function saveState(
  project: ProjectRequest,
  state: EditorState,
): Promise<string | null> {
  const method = editorStateRequests.editorSaveState;
  try {
    const answer = (await transport.request(method, {
      ...project,
      state,
    })) as EditorStateSaved;
    if (answer.kind === "saved") return null;
    if (answer.kind === "error") return answer.cause;
    const { cause, next } = workspaceMessage(answer.problem);
    return `${cause} ${next}`;
  } catch {
    return texts.map.requestFailed;
  }
}

type WorkView = WorkList;
