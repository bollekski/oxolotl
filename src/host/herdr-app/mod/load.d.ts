// Types of load.js for the tests; the app loads the JavaScript only.

export type LoadState<Data> =
  | { kind: "loading" }
  | { kind: "empty"; data: Data }
  | { kind: "content"; data: Data }
  | { kind: "error"; detail: string };

export function sameAnswer(a: unknown, b: unknown): boolean;

export function judgeRead(
  failuresInRow: number,
  shown: { kind: string } | null,
  read: { kind: string },
): { failuresInRow: number; replaces: boolean };

export class Loading<Data = unknown> {
  state: LoadState<Data>;
  run(
    ask: () => Promise<Data>,
    isEmpty: (data: Data) => boolean,
  ): Promise<void>;
}
