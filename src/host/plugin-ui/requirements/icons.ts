// The icon of each type of the tree.
import type { WorkItemType } from "../../../logic/work.contract/index.ts";

const svgNamespace = "http://www.w3.org/2000/svg";

/** Outlines in a 16 x 16 box; todos stay off the tree. */
const outlines: Record<Exclude<WorkItemType, "todo">, string> = {
  epic: "M8 2 14 5 8 8 2 5Z M2 8l6 3 6-3 M2 11l6 3 6-3",
  feature: "M3 14V2 M3 3h10l-3 3 3 3H3",
  story: "M4 2h8v12l-4-3-4 3Z",
  bug: "M5 7a3 3 0 0 1 6 0v3a3 3 0 0 1-6 0Z M8 7v6 M2 5l3 2 M14 5l-3 2 M2 13l3-2 M14 13l-3-2 M5.5 2 7 4 M10.5 2 9 4",
};

/** The icon of `type`, named `label` for the pointer and for screen readers. */
export function typeIcon(type: WorkItemType, label: string): HTMLElement {
  if (type === "todo")
    throw new Error(
      "A todo reached the tree of src/host/plugin-ui/requirements; the tab Todos shows it. Report this bug.",
    );
  const icon = document.createElement("span");
  icon.className = `r-icon r-icon-${type}`;
  icon.title = label;
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", label);
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svgNamespace, "path");
  path.setAttribute("d", outlines[type]);
  svg.append(path);
  icon.append(svg);
  return icon;
}
