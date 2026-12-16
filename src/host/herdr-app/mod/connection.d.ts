// Types of connection.js for the tests; the app loads the JavaScript only.

export const serverLabels: {
  readonly project: string;
  readonly address: string;
  readonly token: string;
};

export type FaultKind =
  | "noProject"
  | "remote"
  | "notInstalled"
  | "startFailed"
  | "ended"
  | "silent"
  | "noAnswer";

export const spaceLabel: string;

export const installationLabel: string;

export class PaneFault extends Error {
  constructor(kind: FaultKind, detail: string | null);
  readonly kind: FaultKind;
  readonly detail: string | null;
}

/** What `exec` and `hc` of the app's `herdr` module answer. */
export type ExecResult = { code: number; stdout: string; stderr: string };

export function projectOf(
  space: { folder: string; machine: string | null } | null,
  exec: (
    command: string,
    args: string[],
    options: { cwd: string },
  ) => Promise<ExecResult>,
): Promise<string>;

export type Server = { terminal: string; address: string; token: string };

export function connect(settings: {
  project: string;
  space: string;
  launch: {
    argv: string[];
    env: Record<string, string>;
    installation: string;
  } | null;
  hc: (args: string[]) => Promise<ExecResult>;
  fetch: (
    url: string,
    init: { method: string; headers: Record<string, string> },
  ) => Promise<{ ok: boolean; status: number }>;
  pause: (ms: number) => Promise<void>;
  starting: () => void;
  serving: (terminal: string) => void;
}): Promise<Server>;

export function stopServer(
  terminal: string | null,
  run: (name: string, args: { terminal: string }) => unknown,
): void;
