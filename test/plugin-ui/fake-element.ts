import { vi } from "vitest";

/** The part of a DOM element the editor's pages use, without layout; a test reads what it holds. */
export class Element {
  className = "";
  title = "";
  textContent = "";
  disabled = false;
  hidden = false;
  src = "";
  value = "";
  readonly style: Record<string, string> = {};
  readonly dataset: Record<string, string> = {};
  readonly children: (Element | string)[] = [];
  readonly attributes = new Map<string, string>();
  readonly events = new Map<string, () => void>();
  readonly focus = vi.fn();
  readonly scrollIntoView = vi.fn();
  readonly tag: string;

  constructor(tag: string) {
    this.tag = tag;
  }

  append(...children: (Element | string)[]): void {
    this.children.push(...children);
  }

  replaceChildren(...children: (Element | string)[]): void {
    this.children.length = 0;
    this.append(...children);
  }

  addEventListener(event: string, handler: () => void): void {
    this.events.set(event, handler);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  child(index: number): Element {
    const node = this.children[index];
    if (!(node instanceof Element)) throw new Error(`Missing child ${index}`);
    return node;
  }

  find(predicate: (element: Element) => boolean): Element {
    const match = this.descendants().find(predicate);
    if (match === undefined) throw new Error("Missing matching element");
    return match;
  }

  descendants(): Element[] {
    return this.children.flatMap((child) =>
      child instanceof Element ? [child, ...child.descendants()] : [],
    );
  }

  contains(node: unknown): boolean {
    return node === this || this.descendants().some((own) => own === node);
  }

  press(): void {
    this.events.get("click")?.();
  }

  querySelectorAll(selector: string): Element[] {
    if (selector !== "[data-operator]")
      throw new Error(`Unexpected selector ${selector}`);
    return this.descendants().filter((node) =>
      Object.hasOwn(node.dataset, "operator"),
    );
  }

  get text(): string {
    return (
      this.textContent +
      this.children
        .map((child) => (typeof child === "string" ? child : child.text))
        .join("")
    );
  }
}
