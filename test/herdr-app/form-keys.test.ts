import { describe, expect, it } from "vitest";
import {
  type Control,
  KeyCursor,
} from "../../src/host/herdr-app/mod/views/form-keys.js";

// Story portable-views/130-native-forms: the keyboard of the pane's form views without gpui-kit.

function form() {
  const done: string[] = [];
  const cursor = new KeyCursor();
  const agent: Extract<Control, { kind: "choice" }> = {
    id: "agent",
    kind: "choice",
    value: "b",
    options: [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ],
    pick: (value) => done.push(`picked ${value}`),
  };
  const controls: Control[] = [
    { id: "save", kind: "action", run: () => done.push("saved") },
    agent,
    { id: "model", kind: "text", focus: () => done.push("focused model") },
  ];
  const draw = () => {
    cursor.begin();
    return controls.filter((control) => cursor.place(control));
  };
  draw();
  const press = (keystroke: string) =>
    cursor.key({ keystroke, key: keystroke.replace("shift-", "") }, null, () =>
      done.push("left"),
    );
  return { cursor, agent, done, press, draw };
}

describe("KeyCursor", () => {
  it("moves with Tab and the arrows in the order of the render and wraps", () => {
    const { cursor, press } = form();
    const visited = ["tab", "down", "tab", "tab", "shift-tab", "up"].map(
      (key) => {
        press(key);
        return cursor.at;
      },
    );
    expect(visited).toEqual([
      "save",
      "agent",
      "model",
      "save",
      "model",
      "agent",
    ]);
  });

  it("starts at the last control going back", () => {
    const { cursor, press } = form();
    press("shift-tab");
    expect(cursor.at).toBe("model");
  });

  it("keeps the highlight over a new render", () => {
    const { press, draw } = form();
    press("tab");
    expect(draw().map(({ id }) => id)).toEqual(["save"]);
  });

  it("runs an action and focuses a text field with Enter or Space", () => {
    const { press, done } = form();
    press("tab");
    press("enter");
    press("shift-tab");
    press("space");
    expect(done).toEqual(["saved", "focused model"]);
  });

  it("opens a choice at its value and picks another option", () => {
    const { cursor, press, done } = form();
    press("tab");
    press("tab");
    press("enter");
    expect(cursor.optionAt("agent")).toBe(1);
    press("up");
    press("enter");
    expect(cursor.opened("agent")).toBe(false);
    expect(done).toEqual(["picked a"]);
  });

  it("picks nothing for the value it has or on Escape", () => {
    const { cursor, press, done } = form();
    press("tab");
    press("tab");
    press("enter");
    press("enter");
    press("enter");
    press("down");
    press("escape");
    expect(cursor.opened("agent")).toBe(false);
    expect(done).toEqual([]);
  });

  it("leaves a typed key to the text field and takes Escape to leave it", () => {
    const { cursor, press, done } = form();
    cursor.edit("model", true);
    expect([press("down"), press("enter")]).toEqual([false, false]);
    expect(press("escape")).toBe(true);
    expect(cursor.editing).toBe(false);
    expect(done).toEqual(["left"]);
  });

  it("leaves keys it has no use for to the pane", () => {
    const { press } = form();
    expect([press("left"), press("enter")]).toEqual([false, false]);
    expect(
      new KeyCursor().key({ key: "tab", keystroke: "tab" }, null, () => {}),
    ).toBe(false);
  });

  it("shuts an open list when a click points elsewhere", () => {
    const { cursor, agent } = form();
    cursor.toggle(agent);
    expect(cursor.opened("agent")).toBe(true);
    cursor.point("save");
    expect(cursor.opened("agent")).toBe(false);
  });
});

// Bug portable-views/bugs/herdr-pipeline-model-field-twice: model and effort as one combobox.
describe("KeyCursor over a combobox", () => {
  function combo(value: string) {
    const done: string[] = [];
    const cursor = new KeyCursor();
    const model: Extract<Control, { kind: "combo" }> = {
      id: "model",
      kind: "combo",
      value,
      options: [
        { value: "", label: "agent's default" },
        { value: "small", label: "small" },
        { value: "large", label: "large" },
      ],
      pick: (picked) => done.push(`picked ${picked}`),
      focus: () => done.push("focused model"),
    };
    cursor.begin();
    cursor.place({ id: "save", kind: "action", run: () => done.push("saved") });
    cursor.place(model);
    const press = (keystroke: string) =>
      cursor.key({ keystroke, key: keystroke.replace("alt-", "") }, null, () =>
        done.push("left"),
      );
    return { cursor, model, done, press };
  }

  it("leaves typing to the field and opens the list on Alt+Down at the typed value", () => {
    const { cursor, press } = combo("small");
    cursor.edit("model", true);
    expect([press("down"), press("enter")]).toEqual([false, false]);
    expect(press("alt-down")).toBe(true);
    expect(cursor.optionAt("model")).toBe(1);
  });

  it("moves with Up and Down and picks with Enter, the default included", () => {
    const { cursor, press, done } = combo("free text");
    cursor.edit("model", true);
    press("alt-down");
    expect(cursor.optionAt("model")).toBe(0);
    press("down");
    press("down");
    press("up");
    press("enter");
    press("alt-down");
    press("enter");
    expect(done).toEqual(["picked small", "picked "]);
    expect(cursor.opened("model")).toBe(false);
  });

  it("closes the list on Escape and keeps the text and the keyboard", () => {
    const { cursor, press, done } = combo("my-model");
    cursor.edit("model", true);
    press("alt-down");
    press("down");
    expect(press("escape")).toBe(true);
    expect(cursor.opened("model")).toBe(false);
    expect(cursor.editing).toBe(true);
    expect(done).toEqual([]);
    press("escape");
    expect(done).toEqual(["left"]);
  });

  it("focuses the field with Enter and opens the list with Alt+Down when highlighted", () => {
    const { cursor, press, done } = combo("");
    press("tab");
    expect(press("alt-down")).toBe(false);
    press("tab");
    press("enter");
    expect(done).toEqual(["focused model"]);
    expect(press("alt-down")).toBe(true);
    expect(cursor.opened("model")).toBe(true);
  });

  it("opens and closes the list by its chevron", () => {
    const { cursor, model } = combo("");
    cursor.toggle(model);
    expect(cursor.opened("model")).toBe(true);
    cursor.edit("model", true);
    expect(cursor.opened("model")).toBe(true);
    cursor.toggle(model);
    expect(cursor.opened("model")).toBe(false);
  });
});
