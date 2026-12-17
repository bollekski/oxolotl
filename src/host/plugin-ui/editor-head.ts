import type {
  EditorPage,
  ProjectRequest,
} from "../ui-facade.contract/index.ts";
import { agentsMenu } from "./agents-menu.ts";
import { editorLocation } from "./editor-navigation.ts";
import { button, el, element } from "./element.ts";
import { texts } from "./frame.ts";
import { icon } from "./map/svg.ts";

type Crumb = { label: string; open?: () => void };
export type EditorPath = readonly [Crumb, ...Crumb[]];

export function createEditorHead(
  name: string,
  initial: EditorPage,
  pick: (page: Exclude<EditorPage, "pipelines">) => void,
  projectRequest: ProjectRequest,
) {
  let project = name;
  let current = editorLocation(initial);
  let workViews = true;
  let workView = current.page === "work" ? current.view : "map";
  let mapPath: EditorPath = [{ label: project }];
  let backToParent: (() => void) | null = null;
  const back = iconButton("back", texts.shell.back, () => backToParent?.());
  const path = element("nav", "t-path");
  path.setAttribute("aria-label", texts.shell.crumbs);
  const breadcrumbs = el("div", "t-breadcrumbs", back, path);
  const map = tab(
    "t-view",
    () => pick("map"),
    icon("map"),
    el("span", "t-view-label", texts.views.map),
  );
  const list = tab(
    "t-view",
    () => pick("list"),
    icon("list"),
    el("span", "t-view-label", texts.views.list),
  );
  const board = tab(
    "t-view",
    () => pick("board"),
    icon("board"),
    el("span", "t-view-label", texts.views.board),
  );
  for (const [control, label] of [
    [map, texts.views.map],
    [list, texts.views.list],
    [board, texts.views.board],
  ] as const) {
    control.title = label;
    control.setAttribute("aria-label", label);
  }
  const views = tabList("t-views", texts.views.label, map, list, board);
  const divider = element("span", "t-divider");
  const work = tab("t-tab", () => pick(workView), texts.shell.work);
  const count = element("span", "t-count");
  const runs = tab("t-tab", () => pick("runs"), `${texts.runs.tab} `, count);
  const tabs = tabList("t-tabs", texts.shell.pages, work, runs);
  const waitingCount = element("span", "t-waiting-count");
  const waiting = button(
    "t-waiting",
    () => pick("runs"),
    icon("bell"),
    waitingCount,
    el("span", "t-waiting-label", ` ${texts.shell.waiting}`),
  );
  waiting.title = texts.shell.waitingHint;
  waiting.hidden = true;
  const gear = iconButton("gear", texts.settings.tab, () => pick("settings"));
  const agents = agentsMenu(projectRequest, () => pick("companion"));
  const actions = el("div", "t-head-actions", waiting, agents.view, gear);
  const view = element("header", "t-head");
  const narrow = matchMedia("(width < 640px)");

  function arrange(): void {
    // Match the focus order to the visual order at both widths.
    const focused = document.activeElement;
    view.replaceChildren(
      ...(narrow.matches
        ? [tabs, actions, breadcrumbs, views, divider]
        : [breadcrumbs, views, divider, tabs, actions]),
    );
    if (focused && focused instanceof HTMLElement && view.contains(focused))
      focused.focus();
  }
  arrange();
  narrow.addEventListener("change", arrange);

  function drawPath(): void {
    const active: EditorPath =
      current.page === "runs"
        ? [{ label: project }, { label: texts.runs.tab }]
        : current.page === "settings"
          ? [{ label: project }, { label: texts.settings.tab }]
          : current.page === "companion"
            ? [{ label: project }, { label: texts.companion.title }]
            : current.view === "map"
              ? mapPath
              : [{ label: project }];
    back.disabled =
      current.page !== "work" ||
      current.view !== "map" ||
      backToParent === null;
    path.title = active
      .map(({ label }) => label)
      .join(` ${texts.map.crumbSep} `);
    const visible =
      active.length > 3 ? [active[0], null, ...active.slice(-2)] : active;
    path.replaceChildren();
    for (const [index, crumb] of visible.entries()) {
      if (index > 0) path.append(separator(texts.map.crumbSep));
      if (crumb === null) {
        path.append(separator("…"));
        continue;
      }
      const node =
        crumb.open === undefined
          ? element("span", "t-crumb", crumb.label)
          : button("t-crumb", crumb.open, crumb.label);
      if (index === visible.length - 1)
        node.setAttribute("aria-current", "page");
      path.append(node);
    }
  }

  function show(): void {
    const onWork = current.page === "work";
    views.hidden = !onWork || !workViews;
    divider.hidden = views.hidden;
    work.setAttribute("aria-selected", String(onWork));
    runs.setAttribute("aria-selected", String(current.page === "runs"));
    gear.setAttribute("aria-pressed", String(current.page === "settings"));
    agents.trigger.setAttribute(
      "aria-pressed",
      String(current.page === "companion"),
    );
    map.setAttribute("aria-selected", String(onWork && current.view === "map"));
    list.setAttribute(
      "aria-selected",
      String(onWork && current.view === "list"),
    );
    board.setAttribute(
      "aria-selected",
      String(onWork && current.view === "board"),
    );
    drawPath();
  }

  show();
  return {
    view,
    feedback: agents.feedback,
    turn(page: EditorPage): void {
      const previous = current.page;
      current = editorLocation(page);
      if (current.page === "work") workView = current.view;
      show();
      if (current.page !== previous) {
        const selected = {
          work,
          runs,
          settings: gear,
          companion: agents.trigger,
        }[current.page];
        selected.focus();
      }
    },
    updateProject(name: string): void {
      if (mapPath.length === 1) mapPath = [{ label: name }];
      project = name;
      drawPath();
    },
    updateMapPath(path: EditorPath, back: (() => void) | null): void {
      mapPath = path;
      backToParent = back;
      if (current.page === "work" && current.view === "map") drawPath();
    },
    updateRunCount(total: number | null): void {
      count.textContent = total === null ? "" : String(total);
    },
    showWorkViews(available: boolean): void {
      if (available === workViews) return;
      workViews = available;
      show();
    },
    updateWaitingCount(total: number | null): void {
      waiting.hidden = total === null || total === 0;
      if (total === null || total === 0) return;
      waitingCount.textContent = String(total);
      waiting.setAttribute("aria-label", `${total} ${texts.shell.waiting}`);
    },
    close(): void {
      agents.close();
      narrow.removeEventListener("change", arrange);
    },
  };
}

function tabList(
  className: string,
  label: string,
  ...tabs: HTMLButtonElement[]
): HTMLElement {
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
        End: last,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next]?.focus();
    });
  });
  return view;
}

function tab(
  className: string,
  pick: () => void,
  ...children: (Node | string)[]
): HTMLButtonElement {
  const control = button(className, pick, ...children);
  control.setAttribute("role", "tab");
  return control;
}

function iconButton(
  name: "back" | "gear",
  label: string,
  pick: () => void,
): HTMLButtonElement {
  const control = button("t-head-icon", pick, icon(name));
  control.title = label;
  control.setAttribute("aria-label", label);
  return control;
}

function separator(text: string): HTMLElement {
  const node = element("span", "t-path-sep", text);
  node.setAttribute("aria-hidden", "true");
  return node;
}
