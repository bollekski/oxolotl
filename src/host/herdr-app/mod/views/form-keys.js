// The keyboard of the pane's form views (settings, pipelines, start; story
// portable-views/130-native-forms). gpui-base's controls bring no keyboard of their own beyond Tab
// (docs/herdr-facts.md, "The form views"), so each view keeps a highlight over its controls in the
// order it draws them: ↓ or Tab moves it on, ↑ or Shift+Tab back, Enter or Space works the
// highlighted control, and on an open list ↑ and ↓ move through its options and Escape closes it.
// A text field takes the keys while it has the keyboard; Escape hands them back to the view. A
// combobox is a text field with a list: Alt+↓ opens its list while typing, and Escape first closes
// the list and keeps the text.

/**
 * The controls a view drew in its last render and the highlight over them. A control is
 * `{id, kind: "action", run(cx)}`, `{id, kind: "choice", options: [{value, label}], value,
 * pick(value, cx)}`, `{id, kind: "text", focus()}` or a combobox `{id, kind: "combo", options,
 * value, pick(value, cx), focus()}`, whose value is the text typed.
 */
export class KeyCursor {
  constructor() {
    this.controls = [];
    this.at = null;
    /** The open list of a choice: its id and the option highlighted. */
    this.list = null;
    /** Whether a text field has the keyboard. */
    this.editing = false;
  }

  /** Starts a render: the controls it places replace the last ones. */
  begin() {
    this.controls = [];
  }

  /** Places a control in the order of the render; returns whether it is highlighted. */
  place(control) {
    this.controls.push(control);
    return this.at === control.id;
  }

  /** Whether the list of the choice `id` is open. */
  opened(id) {
    return this.list?.id === id;
  }

  /** The option highlighted in the open list of `id`; -1 when it is shut. */
  optionAt(id) {
    return this.opened(id) ? this.list.index : -1;
  }

  /** A click on a control moves the highlight there. */
  point(id) {
    this.at = id;
    if (this.list !== null && this.list.id !== id) this.list = null;
  }

  /** Opens or shuts the list of a choice by click. */
  toggle(choice) {
    this.point(choice.id);
    this.list = this.opened(choice.id) ? null : listAt(choice);
  }

  /** A text field took or gave up the keyboard. */
  edit(id, editing) {
    this.editing = editing;
    if (editing) this.point(id);
  }

  /** Handles a key of the view; true when it did something with it. `leave()` takes the keyboard from a text field. */
  key(event, cx, leave) {
    if (this.list !== null) return this.listKey(event, cx);
    if (event.keystroke === "alt-down") return this.openCombo();
    if (this.editing) {
      if (event.key !== "escape") return false;
      this.editing = false;
      leave();
      return true;
    }
    switch (event.keystroke) {
      case "down":
      case "tab":
        return this.move(1);
      case "up":
      case "shift-tab":
        return this.move(-1);
      case "enter":
      case "space":
        return this.work(cx);
      default:
        return false;
    }
  }

  move(by) {
    if (this.controls.length === 0) return false;
    const index = this.controls.findIndex(({ id }) => id === this.at);
    const next =
      index === -1
        ? by > 0
          ? 0
          : this.controls.length - 1
        : (index + by + this.controls.length) % this.controls.length;
    this.at = this.controls[next].id;
    return true;
  }

  work(cx) {
    const control = this.controls.find(({ id }) => id === this.at);
    if (control === undefined) return false;
    switch (control.kind) {
      case "action":
        control.run(cx);
        return true;
      case "choice":
        this.list = listAt(control);
        return true;
      case "text":
      case "combo":
        control.focus();
        return true;
    }
  }

  /** Alt+↓ on a highlighted combobox opens its list. */
  openCombo() {
    const combo = this.controls.find(({ id }) => id === this.at);
    if (combo?.kind !== "combo") return false;
    this.list = listAt(combo);
    return true;
  }

  listKey(event, cx) {
    const choice = this.controls.find(({ id }) => id === this.list.id);
    if (choice === undefined) {
      this.list = null;
      return false;
    }
    const count = choice.options.length;
    switch (event.keystroke) {
      case "down":
      case "tab":
        this.list.index = (this.list.index + 1) % count;
        return true;
      case "up":
      case "shift-tab":
        this.list.index = (this.list.index - 1 + count) % count;
        return true;
      case "enter":
      case "space": {
        const option = choice.options[this.list.index];
        this.list = null;
        if (option.value !== choice.value) choice.pick(option.value, cx);
        return true;
      }
      case "escape":
        this.list = null;
        return true;
      default:
        return false;
    }
  }
}

function listAt(choice) {
  const index = choice.options.findIndex(({ value }) => value === choice.value);
  return { id: choice.id, index: Math.max(index, 0) };
}
