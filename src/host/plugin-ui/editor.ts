// The editor of the plugin: Orca opens it for the marker file (product.model, editorMarker) and
// it shows the work of the project as a star map, as a list tree, and the runs it started. It talks
// to the worker only through plugin.request (docs/components.md, "Contracts between the parts").
import {
  contextFile,
  editorMarker,
} from "../../cross-cutting/product.model/index.ts";
import {
  type ContextOpen,
  DEFAULT_MAP_SETTINGS,
  type EditorPage,
  type EditorState,
  type EditorStateAnswer,
  type EditorStateSaved,
  editorStateRequests,
  FIRST_EDITOR_STATE,
  type MapSettings,
  type MapSettingsAnswer,
  type ProjectRequest,
  requests,
  type WorkList,
} from "../plugin-worker.contract/index.ts";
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
import { messageOf, frame as orca, texts } from "./frame.ts";
import { refreshControls, saveMapControls } from "./map/controls.ts";
import { MAP_CSS } from "./map/css.ts";
import { mountMap } from "./map/map.ts";
import { PIPELINES_CSS } from "./pipelines/page.ts";
import { REQUIREMENTS_CSS } from "./requirements/css.ts";
import { requirementsPage } from "./requirements/page.ts";
import { listenForCompose } from "./runs/compose-dialog.ts";
import { RUNS_CSS } from "./runs/css.ts";
import { type MountedRuns, mountRuns } from "./runs/page.ts";
import { launchOperator } from "./settings/operator.ts";
import {
  mountSettings,
  SETTINGS_CSS,
  type SettingsSection,
} from "./settings/page.ts";
import { COMBO_CSS } from "./setup-fields.ts";
import { seen } from "./sight.ts";
import { START_CSS } from "./start/css.ts";
import { listenForStart, openStart, type StartHost } from "./start/dialog.ts";
import type { StartTarget } from "./start/model.ts";
import { editorStyle } from "./style.ts";
import { workspaceMessage } from "./workspace-message.ts";

const root = element("div", "t-root");
document.head.append(
  element(
    "style",
    "",
    editorStyle +
      MAP_CSS +
      REQUIREMENTS_CSS +
      RUNS_CSS +
      START_CSS +
      PIPELINES_CSS +
      SETTINGS_CSS +
      COMBO_CSS,
  ),
);
document.body.append(root);
listenForCompose();
listenForStart();

/** What the editor remembers; null until a content view read the project's stored state. */
let memory: EditorMemory | null = null;
// Orca removes the frame of a tab that is no longer active, which would drop a waiting save.
window.addEventListener("pagehide", () => void memory?.flush());

/** A content view on show: it takes a new work list in place, until it is closed. */
type ShownContent = {
  workKind: WorkView["kind"];
  refreshable: WorkView["refreshable"];
  update: (work: WorkView) => void;
  close: () => void;
};

/** Null while another view shows. */
let shownContent: ShownContent | null = null;

/**
 * How long the editor stays blank before it shows that it loads. Orca drops the frame whenever
 * its tab leaves the front, and a new frame shows its content within a few hundred milliseconds:
 * a loading view for that short a time only flickers.
 */
const LOADING_DELAY_MS = 300;
/** The loading view that waits to show; null once another view showed. */
let loadingSoon: ReturnType<typeof setTimeout> | null = null;

showLoading();
await start();

/** Shows the work of the editor's project; an empty marker file takes the workspace it is first seen in. */
async function start(): Promise<void> {
  let folder: string | null;
  try {
    folder = await markerFolder(orca, texts.notInEditor);
  } catch (error) {
    show(
      errorView(
        texts.markerErrorTitle,
        messageOf(error),
        texts.markerErrorNext(editorMarker),
      ),
    );
    return;
  }
  let opened: EditorProject;
  try {
    opened = await projectOfMarker(orca, folder);
  } catch {
    const cause = texts.map.requestFailed;
    show(errorView(texts.requestErrorTitle, cause, texts.requestErrorNext));
    return;
  }
  let close = showProject(opened.request);
  followFocus(orca, opened, seen, (project) => {
    close();
    // The memory saves under the project it came from before the next one takes its place.
    void memory?.flush();
    memory = null;
    showLoading();
    close = showProject(project);
  });
}

/** Shows the work of one project and follows every change of its work store until closed. */
function showProject(project: ProjectRequest): () => void {
  const closed = new AbortController();
  let reading = Promise.resolve();
  const reload = (): Promise<void> => {
    const next = reading.then(() => showWork(project, closed.signal, reload));
    reading = next.catch((error: unknown) => console.error(error));
    return next;
  };
  const stop = followWork(orca, project, reload, seen);
  return () => {
    closed.abort();
    stop();
  };
}

/**
 * Asks the worker for the work list and shows it; content on show takes it in place. Once
 * `closed`, another project shows and the answer is dropped.
 */
async function showWork(
  project: ProjectRequest,
  closed: AbortSignal,
  reload: () => Promise<void>,
): Promise<void> {
  if (closed.aborted) return;
  let answer: WorkList;
  try {
    answer = (await orca.plugin.request(
      requests.workList,
      project,
    )) as WorkList;
  } catch (error) {
    if (closed.aborted) return;
    show(
      errorView(
        texts.requestErrorTitle,
        messageOf(error),
        texts.requestErrorNext,
      ),
    );
    return;
  }
  if (closed.aborted) return;
  if (answer.kind === "no-workspace") {
    const { cause, next } = workspaceMessage(answer.problem);
    show(errorView(texts.workspaceErrorTitle, cause, next));
    return;
  }
  if (answer.kind === "not-set-up") {
    // A new view each time would drop the feedback of a setup that is starting.
    if (root.querySelector(".t-setup") === null) show(setupView(project));
    return;
  }
  if (
    shownContent?.workKind === answer.kind &&
    shownContent.refreshable === answer.refreshable
  ) {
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
function showLoading(): void {
  show(element("div", "t-center"));
  loadingSoon = setTimeout(() => show(loadingView()), LOADING_DELAY_MS);
}

function show(view: HTMLElement): void {
  if (loadingSoon !== null) clearTimeout(loadingSoon);
  loadingSoon = null;
  shownContent?.close();
  shownContent = null;
  root.replaceChildren(view);
}

function loadingView(): HTMLElement {
  const view = element("div", "t-center");
  view.setAttribute("role", "status");
  view.append(element("div", "t-loading", texts.loading));
  return view;
}

function emptyView(workDir: string, project: ProjectRequest): HTMLElement {
  const action = element("button", "t-button", texts.openContext(contextFile));
  const failure = element("div", "t-inline-error");
  failure.setAttribute("role", "alert");
  failure.hidden = true;
  action.addEventListener(
    "click",
    () => void openContext(project, action, failure),
  );
  const message = element("div", "t-message");
  message.append(
    element("h2", "t-title", texts.emptyTitle),
    element("p", "t-text", texts.emptyDescription(workDir, contextFile)),
    action,
    failure,
  );
  return centered(message);
}

async function openContext(
  project: ProjectRequest,
  action: HTMLButtonElement,
  failure: HTMLElement,
): Promise<void> {
  action.disabled = true;
  action.textContent = texts.openingContext(contextFile);
  failure.hidden = true;
  let cause: string | null;
  try {
    const answer = (await orca.plugin.request(
      requests.contextOpen,
      project,
    )) as ContextOpen;
    cause = causeOf(answer);
  } catch (error) {
    cause = messageOf(error);
  }
  action.disabled = false;
  action.textContent = texts.openContext(contextFile);
  if (cause === null) return;
  failure.replaceChildren(
    element("strong", "", texts.openContextFailed(contextFile)),
    element("span", "", cause),
  );
  failure.hidden = false;
}

/** Why Orca did not open the ProjectContext file, with the next step where the editor knows it. */
function causeOf(answer: ContextOpen): string | null {
  switch (answer.kind) {
    case "opened":
      return null;
    case "error":
      return answer.cause;
    case "no-workspace": {
      const { cause, next } = workspaceMessage(answer.problem);
      return `${cause} ${next}`;
    }
  }
}

/** The only view of a project without settings: one action starts the guided setup. */
function setupView(project: ProjectRequest): HTMLElement {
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
    failure.replaceChildren(
      element("strong", "", t.failed),
      element("span", "", cause),
    );
    failure.hidden = false;
  });
  const message = element("div", "t-message t-setup");
  message.append(
    element("h2", "t-title", t.title),
    element("p", "t-text", t.intro),
    element("p", "t-text", t.steps),
    action,
    status,
    failure,
  );
  return centered(message);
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
async function contentView(
  work: WorkView,
  project: ProjectRequest,
  reload: () => Promise<void>,
): Promise<{ view: HTMLElement; content: ShownContent | null }> {
  await memory?.flush();
  const stored = await storedState(project);
  if (stored.kind === "unavailable")
    return { view: stored.view, content: null };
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
    map: element("div", "t-page"),
    list: element("div", "t-page"),
    runs: element("div", "t-page"),
    settings: element("div", "t-page"),
  };
  let shown = initialEditorPage(stored.savedPage, window.innerWidth);
  const initial = editorLocation(shown);
  let settingsSection: SettingsSection =
    initial.page === "settings" ? initial.section : "project";
  const projectName =
    work.kind === "content"
      ? work.project
      : (project.project?.split(/[/\\]/).filter(Boolean).at(-1) ??
        texts.map.kinds.project);
  const head = createEditorHead(projectName, shown, (page) => {
    if (page === "settings") openSettings(settingsSection);
    else turn(page);
  });
  const showShown = () => {
    const destination = editorLocation(shown);
    const visible =
      pages[destination.page === "work" ? destination.view : destination.page];
    for (const page of Object.values(pages)) page.hidden = page !== visible;
  };
  let runs: MountedRuns | null = null;
  const settings = mountSettings(
    pages.settings,
    project,
    settingsSection,
    openSettings,
  );

  function openSettings(section: SettingsSection): void {
    const page = section === "pipelines" ? "pipelines" : "settings";
    if (page === shown && section === settingsSection) return;
    settingsSection = section;
    settings.select(section);
    if (page !== shown) reveal(page);
    settings.reload();
  }
  function reveal(page: EditorPage): void {
    shown = page;
    showShown();
    head.turn(page);
    kept.remember({ page });
    // Only typing needs to rest before a save; a turn is saved at once.
    void kept.flush();
  }
  function turn(page: "map" | "list" | "runs"): void {
    if (page === shown) return;
    reveal(page);
    if (page === "runs") runs?.enter();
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
  const map =
    work.kind !== "content"
      ? null
      : mountMap(pages.map, {
          project,
          name: work.project,
          items: work.items,
          todos: work.todos,
          settings: stored.settings,
          reload: work.refreshable === true ? reload : null,
          showPath: head.updateMapPath,
          showWaitingCount: head.updateWaitingCount,
          start,
          composeRun: (items) => {
            turn("runs");
            runs?.compose(items);
          },
        });
  const list =
    work.kind !== "content"
      ? null
      : requirementsPage(project, work, {
          memory: kept.state().list,
          keep: (list) => kept.remember({ list }),
          start,
        });
  if (list !== null) pages.list.append(list.view);
  const refreshFailure = element("span", "k-fail");
  refreshFailure.setAttribute("role", "alert");
  const refresh =
    work.refreshable === true && work.kind !== "content"
      ? el(
          "div",
          "k-actions",
          ...refreshControls(
            reload,
            stored.settings.refreshSeconds,
            (refreshSeconds) =>
              saveMapControls({
                project,
                settings: { ...stored.settings, refreshSeconds },
                fail: refreshFailure,
              }),
            refreshFailure,
          ),
          refreshFailure,
        )
      : null;
  let drawnState: string | undefined;
  const drawWorkState = (answer: Exclude<WorkView, { kind: "content" }>) => {
    const state = JSON.stringify(answer);
    if (state === drawnState) return;
    drawnState = state;
    for (const page of ["map", "list"] as const) {
      const wrapper = element("div", "a-page t-work-state");
      if (page === "map" && refresh !== null) wrapper.append(refresh);
      wrapper.append(
        answer.kind === "empty"
          ? answer.workDir === null
            ? centered(
                el(
                  "div",
                  "t-message",
                  element("h2", "t-title", texts.emptyTitle),
                  element("p", "t-text", texts.map.trackerEmpty),
                ),
              )
            : emptyView(answer.workDir, project)
          : errorView(
              texts.storeErrorTitle,
              answer.cause,
              answer.refreshable === true
                ? texts.map.trackerErrorNext
                : texts.storeErrorNext,
            ),
      );
      pages[page].replaceChildren(wrapper);
    }
  };
  if (work.kind !== "content") drawWorkState(work);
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
  if (shown === "runs") runs.enter();
  else runs.refreshCount();
  if (!pages.settings.hidden) settings.reload();
  const view = element("div", "t-pages");
  view.append(head.view, failure, ...Object.values(pages));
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
        } else {
          drawWorkState(answer);
        }
        if (pages.runs.hidden) mounted.refreshCount();
        else mounted.reload();
        if (!pages.settings.hidden) settings.reload();
      },
      close: () => {
        head.close();
        map?.close();
        mounted.close();
        settings.close();
      },
    },
  };
}

/**
 * The map settings and the editor's state stored for the project, with why an entry is unusable
 * and gives way to the first start; or why there is nothing to open with.
 */
async function storedState(project: ProjectRequest): Promise<
  | {
      kind: "stored";
      settings: MapSettings;
      state: EditorState;
      savedPage: EditorPage | null;
      broken: string[];
    }
  | { kind: "unavailable"; view: HTMLElement }
> {
  let method: string = requests.mapSettings;
  let map: MapSettingsAnswer;
  let editor: EditorStateAnswer;
  try {
    map = (await orca.plugin.request(method, project)) as MapSettingsAnswer;
    method = editorStateRequests.editorState;
    editor = (await orca.plugin.request(method, project)) as EditorStateAnswer;
  } catch {
    const cause = texts.map.requestFailed;
    return {
      kind: "unavailable",
      view: errorView(texts.requestErrorTitle, cause, texts.requestErrorNext),
    };
  }
  for (const answer of [map, editor]) {
    if (answer.kind !== "no-workspace") continue;
    const { cause, next } = workspaceMessage(answer.problem);
    return {
      kind: "unavailable",
      view: errorView(texts.workspaceErrorTitle, cause, next),
    };
  }
  const saved = editor.kind === "state" ? editor.state : null;
  return {
    kind: "stored",
    settings: map.kind === "settings" ? map.settings : DEFAULT_MAP_SETTINGS,
    state: saved ?? FIRST_EDITOR_STATE,
    savedPage: saved?.page ?? null,
    broken: [map, editor].flatMap((answer) =>
      answer.kind === "error" ? [answer.cause] : [],
    ),
  };
}

/** Hands the state to the worker; why it was not kept, null when it was. */
async function saveState(
  project: ProjectRequest,
  state: EditorState,
): Promise<string | null> {
  const method = editorStateRequests.editorSaveState;
  try {
    const answer = (await orca.plugin.request(method, {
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

type WorkView = Exclude<
  WorkList,
  { kind: "no-workspace" } | { kind: "not-set-up" }
>;
