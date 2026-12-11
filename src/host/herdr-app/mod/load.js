// What a view shows of the data it asked for: one of the four states of .claude/rules/ui.md.

import { messageOf } from "./message.js";

/** Holds a view's data: `state` is loading, empty, error (with the cause) or content. */
/**
 * Whether two answers show the same: a view redraws only when they differ, since every redraw of
 * a mod redraws the whole window.
 */
export function sameAnswer(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Judges a timed read against what the view shows: returns the reads that failed in a row since
 * the last one that answered, and whether the read replaces what is in sight. Agents rewrite the
 * work store's files while a view reads them, so a single failed read keeps an answer in sight and
 * the next read decides; a second failure in a row, or a failure with no answer in sight, shows.
 */
export function judgeRead(failuresInRow, shown, read) {
  if (read.kind !== "error") return { failuresInRow: 0, replaces: true };
  const failures = failuresInRow + 1;
  const answered =
    shown !== null && shown.kind !== "loading" && shown.kind !== "error";
  return { failuresInRow: failures, replaces: !answered || failures > 1 };
}

export class Loading {
  constructor() {
    this.state = { kind: "loading" };
  }

  /**
   * Asks for the data and settles in empty or content as `isEmpty` judges the answer, or in error
   * with the cause the request failed with.
   */
  async run(ask, isEmpty) {
    this.state = { kind: "loading" };
    try {
      const data = await ask();
      this.state = { kind: isEmpty(data) ? "empty" : "content", data };
    } catch (error) {
      this.state = {
        kind: "error",
        detail: messageOf(error),
      };
    }
  }
}
