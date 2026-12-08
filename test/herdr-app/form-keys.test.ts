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
