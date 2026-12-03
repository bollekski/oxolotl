// The text of --help, generated from the command table so it cannot drift from the commands.

export type CommandHelp = {
  /** One or two words, such as "todo add". */
  name: string;
  /** The arguments after the name, as in the usage line. */
  synopsis: string;
  /** What the command does, in a sentence or two. */
  summary: string;
};

const exitCodes =
  "Exit codes: 0 success, 1 failure (reason on stderr), 2 usage error.";

function entryOf(cliName: string, command: CommandHelp): string {
  return `  ${cliName} ${command.name} ${command.synopsis}\n      ${command.summary}\n`;
}

/** The overview `oxo --help` prints: every command with its summary. */
export function renderOverview(
  cliName: string,
  commands: CommandHelp[],
): string {
  return [
    `${cliName} reads the work store of the git repository around the current folder.`,
    "Add --json to a command for its versioned output (docs/cli-json.md); the plain text is for people.",
    "",
    `Run \`${cliName} <command> --help\` for one command.`,
    "",
    "Commands:",
    ...commands.map((command) => entryOf(cliName, command)),
    exitCodes,
    "",
  ].join("\n");
}

/** The help of the given commands, as printed for `oxo <command> --help`. */
export function renderCommandHelp(
  cliName: string,
  commands: CommandHelp[],
): string {
  return [
    ...commands.map((command) => entryOf(cliName, command)),
    exitCodes,
    "",
  ].join("\n");
}
