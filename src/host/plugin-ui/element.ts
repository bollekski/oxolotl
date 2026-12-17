/** A new element of the editor with its class, none for "", and its text. */
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className !== "") node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

type Child = Node | string;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: Child[]
): HTMLElementTagNameMap[K];
export function el(
  tag: string,
  className: string,
  ...children: Child[]
): HTMLElement;
export function el(
  tag: string,
  className: string,
  ...children: Child[]
): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

const svgNamespace = "http://www.w3.org/2000/svg";

/** An outline drawn by one path in a square box; its label belongs to the element around it. */
export function outline(box: number, d: string): SVGElement {
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("viewBox", `0 0 ${box} ${box}`);
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svgNamespace, "path");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}

/** A `<button type="button">` that calls `press` on a click. */
export function button(
  className: string,
  press: () => void,
  ...children: Child[]
): HTMLButtonElement {
  const node = el("button", className, ...children);
  node.type = "button";
  node.addEventListener("click", press);
  return node;
}

/** A loading message announced without moving focus. */
export function loadingNote(text: string): HTMLElement {
  const note = el("div", "a-note", el("span", "a-spin"), text);
  note.setAttribute("role", "status");
  return note;
}

/** Marks a dialog node so a redraw can restore its focus or scroll position. */
export function keyed<T extends HTMLElement>(node: T, key: string): T {
  node.dataset.key = key;
  return node;
}
