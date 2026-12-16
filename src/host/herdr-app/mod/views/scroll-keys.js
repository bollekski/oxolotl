// Scrolls an area by keyboard: gpui-base's ScrollHandle only reveals a child, so the area carries an
// unseen marker at the place to reveal (docs/herdr-facts.md, "Runs as cards").

/** How far one arrow key moves, in the script's pixels. */
const LINE = 48;

/**
 * The place an area has to reveal so that `key` scrolls it; null when the key scrolls nothing.
 * `offset` is how far the area stands scrolled, `viewport` the height in sight, `content` that of
 * all it holds.
 */
export function revealAfter(key, { offset, viewport, content }) {
  const targets = {
    up: offset - LINE,
    down: offset + LINE,
    pageup: offset - viewport,
    pagedown: offset + viewport,
    home: 0,
    end: content,
  };
  if (!Object.hasOwn(targets, key)) return null;
  const top = Math.max(0, Math.min(targets[key], content - viewport));
  return top < offset ? top : top + viewport;
}
