// What a view shows of the data it asked for: one of the four states of .claude/rules/ui.md.

import { messageOf } from "./message.js";

/** Holds a view's data: `state` is loading, empty, error (with the cause) or content. */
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
