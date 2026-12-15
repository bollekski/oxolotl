/**
 * What shows the views, as their texts name it. A `plugin` host runs the views in an editor of its
 * own, keeps their log and settings and is the runner too; its `command` restarts the plugin. A
 * `server` host takes them from `oxo ui`, whose runner is any.
 */
export type HostIdentity =
  | { readonly kind: "plugin"; readonly name: string; readonly command: string }
  | { readonly kind: "server"; readonly name: string };

/** The parts of the texts that differ by host, in one language. */
export type HostPhrases = {
  readonly name: string;
  /** The runner as a sentence's subject, as a label, and as the place of an agent. */
  readonly runner: string;
  readonly runnerLabel: string;
  readonly inRunner: string;
  readonly fromRunner: string;
  readonly runState: string;
  readonly inTabs: string;
  readonly inTerminalTabs: string;
  /** What starts agents, as a runner's answer relates to it. */
  readonly starter: string;
  readonly inEditor: string;
  readonly sourceControl: string;
  /** A request failed: what happened, then the next step for each place that says so. */
  readonly failed: string;
  readonly checkHost: string;
  readonly readLogAndReopen: string;
  readonly reopenMarker: string;
  readonly reopen: string;
  readonly ifItStays: string;
  readonly settingsPlace: string;
  readonly settingsName: string;
  readonly settingsFailed: string;
  readonly operatorSettings: string;
  readonly logName: string;
  readonly openLog: string;
  readonly readingLog: string;
  readonly emptyLog: string;
  readonly openProject: string;
  readonly unlisted: (path: string) => string;
  readonly unlistedNext: string;
  readonly agentsFailedNext: string;
  readonly peekDenied: string;
  readonly unknownAnswerNext: string;
};
