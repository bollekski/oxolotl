import type { ViewHost } from "../ui-facade.contract/index.ts";

/** What the handlers of the facade use: the host, and where they register their answers. */
export type UiContext = ViewHost & {
  /** Answers the request `name` with `answer`; a second answer for one name throws. */
  handle(name: string, answer: (input: unknown) => Promise<unknown>): void;
};
