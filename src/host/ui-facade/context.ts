import type { ViewHost } from "../ui-facade.contract/index.ts";

/** Why a request that needs the capability navigation did nothing, with `nextStep` for the user. */
export function withoutNavigation(nextStep: string): string {
  return `The program that shows these views cannot open files or bring terminals to the front. ${nextStep}`;
}

/** What the handlers of the facade use: the host, and where they register their answers. */
export type UiContext = ViewHost & {
  /** Answers the request `name` with `answer`; a second answer for one name throws. */
  handle(name: string, answer: (input: unknown) => Promise<unknown>): void;
};
