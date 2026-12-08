// What a key does in the focused requirements tree, free of gpui-kit so that it runs in tests.

/**
 * The step `key` asks for in `list` ({tab, rows}) with the row `active` selected, or null when the
 * tree leaves the key to the pane. A filtered tree is unfolded and keeps its rows.
 */
export function treeStep(key, { tab, rows }, active, filtered) {
  const index = Math.max(
    0,
    rows.findIndex(({ id }) => id === active),
  );
  const row = rows[index];
  if (row === undefined) return null;
  const select = (to) => ({ kind: "select", index: to });
  switch (key) {
    case "up":
      return select(Math.max(0, index - 1));
    case "down":
      return select(Math.min(rows.length - 1, index + 1));
    case "home":
      return select(0);
    case "end":
      return select(rows.length - 1);
    case "enter":
      return { kind: "open", id: row.id };
    case "left":
    case "right":
      return tab === "tree"
        ? foldStep(key === "right", rows, row, filtered)
        : null;
    default:
      return null;
  }
}

function foldStep(open, rows, row, filtered) {
  if (!filtered && row.expanded === !open)
    return { kind: "expand", id: row.id, open };
  const adjacent = open
    ? rows.findIndex(({ parent }) => parent === row.id)
    : rows.findIndex(({ id }) => id === row.parent);
  return adjacent >= 0 ? { kind: "select", index: adjacent } : { kind: "stay" };
}
