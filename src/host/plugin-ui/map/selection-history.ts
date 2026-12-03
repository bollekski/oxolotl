export type MapSelection = {
  level: string | null;
  selected: string | null;
};

const sameSelection = (left: MapSelection, right: MapSelection): boolean =>
  left.level === right.level && left.selected === right.selected;

type HistoryHost = {
  frame: Pick<HTMLElement, "addEventListener">;
  current: () => MapSelection;
  restore: (selection: MapSelection) => void;
};

export function createSelectionHistory({
  frame,
  current,
  restore,
}: HistoryHost) {
  const back: MapSelection[] = [];
  const forward: MapSelection[] = [];

  function travel(from: MapSelection[], to: MapSelection[]): void {
    const before = current();
    for (let target = from.pop(); target !== undefined; target = from.pop()) {
      if (sameSelection(before, target)) continue;
      restore(target);
      // Work edits can turn an old entry into the selection already shown.
      if (sameSelection(before, current())) continue;
      to.push(before);
      return;
    }
  }

  frame.addEventListener("mousedown", suppressBrowserNavigation);
  frame.addEventListener("auxclick", suppressBrowserNavigation);
  frame.addEventListener("mouseup", (event) => {
    suppressBrowserNavigation(event);
    if (event.button === 3) travel(back, forward);
    else if (event.button === 4) travel(forward, back);
  });

  return {
    track(change: () => void): void {
      const before = current();
      change();
      if (sameSelection(before, current())) return;
      back.push(before);
      forward.length = 0;
    },
  };
}

function suppressBrowserNavigation(event: MouseEvent): void {
  if (event.button === 3 || event.button === 4) event.preventDefault();
}
