// Types of load.js for the tests; the app loads the JavaScript only.

export type LoadState<Data> =
  | { kind: "loading" }
  | { kind: "empty"; data: Data }
  | { kind: "content"; data: Data }
  | { kind: "error"; detail: string };

export class Loading<Data = unknown> {
  state: LoadState<Data>;
  run(
    ask: () => Promise<Data>,
    isEmpty: (data: Data) => boolean,
  ): Promise<void>;
}
