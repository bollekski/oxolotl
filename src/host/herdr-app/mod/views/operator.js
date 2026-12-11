// The operator actions of the form views (story portable-views/130-native-forms), as
// src/host/plugin-ui/settings/operator.ts has them: one launch at a time, its state kept until the
// next one, its failure in words.

import { launchFailure } from "../bridge/settings.js";
import { messageOf } from "../message.js";

/** Starts the operator through `operator.launch` and keeps how the last launch went. */
export class OperatorLaunches {
  constructor(facade) {
    this.facade = facade;
    /** idle, starting, started, or failed with its cause. */
    this.state = { kind: "idle" };
  }

  get starting() {
    return this.state.kind === "starting";
  }

  /** Starts the operator with `target` unless a launch is out; `x` words a failure. */
  launch(target, x, cx) {
    if (this.starting) return;
    this.state = { kind: "starting" };
    cx.spawn(async (cx) => {
      try {
        const answer = await this.facade.request(
          "operator.launch",
          {
            project: null,
            target,
          },
          cx,
        );
        if (answer.kind === "cancelled") {
          this.state = { kind: "idle" };
          cx.notify();
          return;
        }
        const cause = launchFailure(answer, x);
        this.state =
          cause === null ? { kind: "started" } : { kind: "failed", cause };
      } catch (error) {
        this.state = {
          kind: "failed",
          cause: `${messageOf(error)} ${x.settings.launchNext}`,
        };
      }
      cx.notify();
    });
  }
}
