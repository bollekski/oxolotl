import {
  type EditorPage,
  editorPages,
} from "../plugin-worker.contract/index.ts";
import { button, el, element } from "./element.ts";
import { texts } from "./frame.ts";

type Crumb = { label: string; open?: () => void };
export type EditorPath = readonly [Crumb, ...Crumb[]];

export function createEditorHead(
  name: string,
  initial: EditorPage,
  pick: (page: EditorPage) => void,
) {
  let project = name;
  let current = initial;
  let mapPath: EditorPath = [{ label: project }];
  let backToParent: (() => void) | null = null;
  const back = button("t-back", () => backToParent?.(), texts.map.backArrow);
  back.title = texts.map.back;
  back.setAttribute("aria-label", texts.map.back);
  const path = element("nav", "t-path");
  const actions = element("div", "t-views");
  actions.setAttribute("role", "tablist");
  actions.setAttribute("aria-label", texts.views.label);
  const tabs = new Map(
    editorPages.map((page) => {
      const label = tabLabel(page);
      const tab = button("t-view", () => pick(page), label);
      tab.title = label;
      tab.setAttribute("role", "tab");
      actions.append(tab);
      return [page, tab];
    }),
  );
  const view = el(
    "header",
    "t-head",
    el("div", "t-breadcrumbs", back, path),
    actions,
  );

  function drawPath(): void {
    const active: EditorPath =
      current === "map" ? mapPath : [{ label: project }];
    back.disabled = current !== "map" || backToParent === null;
    const fullPath = active
      .map(({ label }) => label)
      .join(` ${texts.map.crumbSep} `);
    path.title = fullPath;
    path.setAttribute("aria-label", `${texts.map.crumbs} · ${fullPath}`);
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

  function show(page: EditorPage): void {
    current = page;
    for (const [key, tab] of tabs)
      tab.setAttribute("aria-selected", String(key === page));
    drawPath();
  }

  show(initial);
  return {
    view,
    turn(page: EditorPage): void {
      show(page);
      tabs.get(page)?.focus();
    },
    updateProject(name: string): void {
      project = name;
      drawPath();
    },
    updateMapPath(path: EditorPath, back: (() => void) | null): void {
      mapPath = path;
      backToParent = back;
      if (current === "map") drawPath();
    },
  };
}

function separator(text: string): HTMLElement {
  const node = element("span", "t-path-sep", text);
  node.setAttribute("aria-hidden", "true");
  return node;
}

function tabLabel(page: EditorPage): string {
  switch (page) {
    case "runs":
      return texts.runs.tab;
    case "pipelines":
      return texts.pipelines.tab;
    case "settings":
      return texts.settings.tab;
    default:
      return texts.views[page];
  }
}
