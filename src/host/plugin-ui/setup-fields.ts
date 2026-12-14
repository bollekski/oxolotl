// Model and effort of an agent as comboboxes: a text field with the runner's offers as
// suggestions, free text allowed. The dialog "Start", the dialog "Compose run" and the page
// "Pipelines" share them.

import { button, el } from "./element.ts";
import { texts } from "./frame.ts";
import { type AgentRow, effortsFor, type TypedSetup } from "./step-setups.ts";

let comboCount = 0;

/**
 * The look of the comboboxes. The list floats fixed under its field, so the scrolling dialog body
 * and the rounded step list do not clip it.
 */
export const COMBO_CSS = `
.sd-combo{position:relative;display:flex}
.sd-field .sd-combo input{padding-right:30px}
.sd-combo-toggle{all:unset;box-sizing:border-box;position:absolute;right:1px;top:1px;bottom:1px;width:28px;display:flex;align-items:center;justify-content:center;border-radius:0 5px 5px 0;color:var(--orca-muted-foreground);cursor:pointer;font-size:calc(11rem / 13)}
.sd-combo-toggle:hover{color:var(--orca-foreground)}
.sd-combo-toggle:disabled{opacity:.5;cursor:not-allowed}
.sd-combo-list{position:fixed;z-index:70;box-sizing:border-box;margin:0;padding:4px;list-style:none;max-height:220px;overflow-y:auto;border:1px solid var(--orca-border);border-radius:8px;background:var(--orca-popover,var(--orca-card));color:var(--orca-foreground);box-shadow:0 6px 20px color-mix(in srgb,var(--orca-foreground) 18%,transparent);font-size:1rem}
.sd-combo-list[hidden]{display:none}
.sd-combo-option{min-height:26px;display:flex;align-items:center;padding:0 8px;border-radius:5px;cursor:pointer;overflow-wrap:anywhere}
.sd-combo-option:hover,.sd-combo-option.sd-combo-active{background:var(--orca-muted)}
.sd-combo-option[aria-selected=true]{font-weight:600}
`;

type ComboSpec = {
  label: string;
  value: string;
  options: string[];
  placeholder: string;
  /** The `data-key` a redraw moves the focus by; none on a page that keeps its nodes. */
  key?: string;
  /** Why the field takes nothing; null while it is open. */
  closed?: string | null;
  /** Called on change or on a pick from the list, so typing keeps the caret. */
  commit(value: string): void;
  /** Called while typing by consumers that update their view without rebuilding the field. */
  typed?(value: string): void;
};

/**
 * A labeled text field with a list of suggestions, free text allowed. The arrow button and
 * ArrowDown show every suggestion; typing narrows them. A native datalist would show only the
 * suggestions matching the field's value, and Orca's webview places its popup off the field.
 */
export function combo(spec: ComboSpec): HTMLElement {
  comboCount += 1;
  const listId = `setup-combo-${comboCount}`;
  const input = document.createElement("input");
  input.type = "text";
  input.value = spec.value;
  input.placeholder = spec.placeholder;
  input.spellcheck = false;
  input.autocomplete = "off";
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", listId);
  if (spec.key !== undefined) input.dataset.key = spec.key;
  const list = el("ul", "sd-combo-list");
  list.id = listId;
  list.setAttribute("role", "listbox");
  list.hidden = true;
  const suggestions = new Suggestions(input, list, (option) => {
    input.value = option;
    spec.commit(option);
  });
  const toggle = button(
    "sd-combo-toggle",
    () => {
      if (list.hidden) suggestions.show(spec.options);
      else suggestions.hide();
      input.focus();
    },
    "▾",
  );
  toggle.tabIndex = -1;
  toggle.setAttribute("aria-label", texts.start.showOptions(spec.label));
  // Keeps the focus in the field, so its blur does not close the list the click opens.
  toggle.addEventListener("mousedown", (event) => event.preventDefault());
  if (spec.closed !== undefined && spec.closed !== null) {
    input.disabled = true;
    toggle.disabled = true;
    input.title = spec.closed;
  }
  input.addEventListener("input", () => {
    suggestions.show(matching(spec.options, input.value));
    spec.typed?.(input.value);
  });
  input.addEventListener("keydown", (event) =>
    suggestions.key(event, spec.options),
  );
  input.addEventListener("blur", () => suggestions.hide());
  input.addEventListener("change", () => spec.commit(input.value));
  return el(
    "label",
    "sd-field",
    el("span", "", spec.label),
    el("div", "sd-combo", input, toggle),
    list,
  );
}

const matching = (options: string[], typed: string) => {
  const text = typed.trim().toLowerCase();
  return options.filter((option) => option.toLowerCase().includes(text));
};

/** The open list of a combobox: which suggestions it shows, the active one, and where it floats. */
class Suggestions {
  private shown: string[] = [];
  private active = -1;
  private readonly follow = (event: Event) => {
    if (event.target !== this.list) this.hide();
  };

  private readonly input: HTMLInputElement;
  private readonly list: HTMLElement;
  private readonly pick: (option: string) => void;

  constructor(
    input: HTMLInputElement,
    list: HTMLElement,
    pick: (option: string) => void,
  ) {
    this.input = input;
    this.list = list;
    this.pick = pick;
  }

  /** Shows `options` under the field, the field's value marked; hides the list when none. */
  show(options: string[]): void {
    if (options.length === 0) {
      this.hide();
      return;
    }
    this.shown = options;
    this.list.replaceChildren(
      ...options.map((option, index) => this.optionNode(option, index)),
    );
    this.place();
    if (this.list.hidden) {
      this.list.hidden = false;
      this.input.setAttribute("aria-expanded", "true");
      document.addEventListener("scroll", this.follow, true);
      window.addEventListener("resize", this.follow);
    }
    this.activate(options.indexOf(this.input.value));
  }

  hide(): void {
    if (this.list.hidden) return;
    this.list.hidden = true;
    this.active = -1;
    this.input.setAttribute("aria-expanded", "false");
    this.input.removeAttribute("aria-activedescendant");
    document.removeEventListener("scroll", this.follow, true);
    window.removeEventListener("resize", this.follow);
  }

  /** ArrowDown and ArrowUp open the list and move through it, Enter picks, Esc closes the list only. */
  key(event: KeyboardEvent, options: string[]): void {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (this.list.hidden) this.show(options);
      else this.activate(this.next(event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter" && !this.list.hidden) {
      const option = this.shown[this.active];
      if (option === undefined) return;
      event.preventDefault();
      this.choose(option);
    } else if (event.key === "Escape" && !this.list.hidden) {
      event.preventDefault();
      event.stopPropagation();
      this.hide();
    }
  }

  private next(step: number): number {
    if (this.active < 0) return step > 0 ? 0 : this.shown.length - 1;
    return (this.active + step + this.shown.length) % this.shown.length;
  }

  private choose(option: string): void {
    this.hide();
    this.pick(option);
  }

  private optionNode(option: string, index: number): HTMLElement {
    const node = el("li", "sd-combo-option", option);
    node.id = `${this.list.id}-${index}`;
    node.setAttribute("role", "option");
    node.setAttribute("aria-selected", String(option === this.input.value));
    node.addEventListener("mousedown", (event) => event.preventDefault());
    node.addEventListener("click", () => this.choose(option));
    return node;
  }

  private activate(index: number): void {
    const nodes = [...this.list.children];
    for (const [at, node] of nodes.entries())
      node.classList.toggle("sd-combo-active", at === index);
    this.active = index;
    const node = nodes[index];
    if (node === undefined) {
      this.input.removeAttribute("aria-activedescendant");
      return;
    }
    this.input.setAttribute("aria-activedescendant", node.id);
    node.scrollIntoView({ block: "nearest" });
  }

  /** Under the field, or above it when more room is there. */
  private place(): void {
    const box = this.input.getBoundingClientRect();
    const below = window.innerHeight - box.bottom;
    const style = this.list.style;
    style.left = `${box.left}px`;
    style.width = `${box.width}px`;
    if (below >= 160 || below >= box.top) {
      style.top = `${box.bottom + 2}px`;
      style.bottom = "";
      style.maxHeight = `${Math.min(220, below - 8)}px`;
    } else {
      style.top = "";
      style.bottom = `${window.innerHeight - box.top + 2}px`;
      style.maxHeight = `${Math.min(220, box.top - 8)}px`;
    }
  }
}

/**
 * Model and effort of a step for one run, after `agentField` when the run can pick the agent;
 * `commit` gets both after a change of either.
 */
export function setupFields(
  row: AgentRow,
  commit: (setup: TypedSetup) => void,
  typed?: (setup: TypedSetup) => void,
  agentField?: HTMLElement,
): HTMLElement {
  const s = texts.start;
  let current = { model: row.model, effort: row.effort };
  const update =
    (field: keyof TypedSetup, notify: (setup: TypedSetup) => void) =>
    (value: string) => {
      current = { ...current, [field]: value };
      notify(current);
    };
  return el(
    "div",
    agentField === undefined
      ? "sd-fields sd-step-fields"
      : "sd-fields sd-step-fields sd-agent-fields",
    ...(agentField === undefined ? [] : [agentField]),
    combo({
      label: s.modelLabel,
      value: row.model,
      options: row.models,
      placeholder: s.agentDefault,
      key: `model:${row.id}`,
      commit: update("model", commit),
      ...(typed === undefined ? {} : { typed: update("model", typed) }),
    }),
    combo({
      label: s.effortLabel,
      value: row.efforts === null ? "" : row.effort,
      get options() {
        return effortsFor(row.offer ?? row, current.model) ?? [];
      },
      placeholder: s.agentDefault,
      key: `effort:${row.id}`,
      closed:
        row.efforts === null ? s.noEffort(texts.agentName(row.agent)) : null,
      commit: update("effort", commit),
      ...(typed === undefined ? {} : { typed: update("effort", typed) }),
    }),
  );
}
