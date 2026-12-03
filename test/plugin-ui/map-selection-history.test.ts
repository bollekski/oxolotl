import { describe, expect, it } from "vitest";
import {
  createSelectionHistory,
  type MapSelection,
} from "../../src/host/plugin-ui/map/selection-history.ts";

const project = { level: null, selected: null };
const first = { level: "feature", selected: "first" };
const second = { level: "feature", selected: "second" };
const third = { level: "feature", selected: "third" };

function setup() {
  const frame = new EventTarget();
  let selection: MapSelection = project;
  const unavailable = new Set<MapSelection>();
  const current = () => selection;
  const history = createSelectionHistory({
    frame,
    current,
    restore: (target) => {
      if (!unavailable.has(target)) selection = target;
    },
  });
  return {
    frame,
    current,
    unavailable,
    select: (target: MapSelection) =>
      history.track(() => {
        selection = target;
      }),
  };
}

function press(frame: EventTarget, button: number): void {
  for (const type of ["mousedown", "mouseup", "auxclick"]) {
    const event = Object.assign(new Event(type, { cancelable: true }), {
      button,
    });
    frame.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(button === 3 || button === 4);
  }
}

describe("map selection history", () => {
  it("moves one entry per side-button press, restoring the field and the selected star", () => {
    const map = setup();
    map.select(first);
    map.select(second);

    press(map.frame, 3);
    expect(map.current()).toEqual(first);
    press(map.frame, 3);
    press(map.frame, 3);
    expect(map.current()).toEqual(project);
    press(map.frame, 4);
    expect(map.current()).toEqual(first);
    press(map.frame, 4);
    press(map.frame, 4);
    expect(map.current()).toEqual(second);
  });

  it("keeps forward history on unchanged selection and clears it on a new selection", () => {
    const map = setup();
    map.select(first);
    map.select(second);
    press(map.frame, 3);

    map.select(first);
    press(map.frame, 0);
    press(map.frame, 1);
    expect(map.current()).toEqual(first);
    press(map.frame, 4);
    expect(map.current()).toEqual(second);
    press(map.frame, 3);

    map.select(third);
    press(map.frame, 4);
    expect(map.current()).toEqual(third);
    press(map.frame, 3);
    expect(map.current()).toEqual(first);
  });

  it("passes over an entry when restoring it leaves the map where it is", () => {
    const map = setup();
    map.select(first);
    map.select(second);
    map.unavailable.add(first);

    press(map.frame, 3);
    expect(map.current()).toEqual(project);
    press(map.frame, 4);
    expect(map.current()).toEqual(second);
  });
});
