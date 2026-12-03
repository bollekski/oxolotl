// Reads a skill's Markdown for the names it gives the CLI: the skill name in the frontmatter and
// every command call written as code, `<binary> <command> ...` in an inline span or a fenced line.
// The skill name must be the product name, and every such call must use cliName as its binary.

type KnownCommands = { cliName: string; commands: string[] };
type Known = KnownCommands & { name: string };
type Call = { line: number; binary: string; command: string };

/**
 * The commands in the usage the CLI prints, one `Usage: <cliName> <command> ...` per line. A command
 * is every word before the first argument or option, such as "todo add".
 */
export function commandsOf(usage: string, cliName: string): string[] {
  const prefix = `Usage: ${cliName} `;
  const commands = usage
    .split("\n")
    .filter((line) => line.startsWith(prefix))
    .map((line) => commandWordsOf(line.slice(prefix.length)));
  if (commands.length === 0) {
    throw new Error(
      `The usage holds no line starting with "${prefix}"; check what the CLI prints without arguments.`,
    );
  }
  return commands;
}

/** The leading plain words of a call, up to the first argument, option or redirection. */
function commandWordsOf(call: string): string {
  const words: string[] = [];
  for (const word of call.split(" ")) {
    if (!/^[a-z][a-z0-9-]*$/.test(word)) break;
    words.push(word);
  }
  return words.join(" ");
}

/** One message per name in the skill that differs from the product name, cliName or the CLI's commands. */
export function checkSkill(text: string, known: Known): string[] {
  return [
    ...checkName(text, known),
    ...callsOf(text).flatMap((call) => checkCall(call, known)),
  ];
}

export function checkSkillCommands(
  text: string,
  known: KnownCommands,
): string[] {
  return callsOf(text)
    .filter(({ binary }) => binary === known.cliName)
    .flatMap((call) => checkCall(call, known));
}

function checkName(text: string, known: Known): string[] {
  const lines = frontmatterOf(text);
  const index = lines.findIndex((line) => line.startsWith("name:"));
  if (index === -1) return ["frontmatter: the skill has no name"];
  const name = (lines[index] as string).slice("name:".length).trim();
  if (name === known.name) return [];
  return [
    `line ${index + 1}: skill name is "${name}", product.model says name "${known.name}"`,
  ];
}

function checkCall(call: Call, known: KnownCommands): string[] {
  const where = `line ${call.line}: "${call.binary} ${call.command}"`;
  if (call.binary !== known.cliName) {
    return [
      `${where} calls "${call.binary}", product.model says cliName "${known.cliName}"`,
    ];
  }
  if (known.commands.includes(call.command)) return [];
  return [
    `${where} names a command that "${known.cliName} --help" does not list`,
  ];
}

/** The frontmatter lines, the opening `---` included so indexes match line numbers - 1. */
function frontmatterOf(text: string): string[] {
  const lines = text.split("\n");
  if (lines[0] !== "---") return [];
  const end = lines.indexOf("---", 1);
  return end === -1 ? [] : lines.slice(0, end);
}

const callPattern = /^([a-z][a-z0-9-]*) (.*)$/;

function callsOf(text: string): Call[] {
  return codeOf(text).flatMap(({ line, code }) => {
    const match = callPattern.exec(code.trim());
    if (match === null) return [];
    const command = commandWordsOf(match[2] as string);
    if (command === "") return [];
    return [{ line, binary: match[1] as string, command }];
  });
}

/** Every inline code span and every line inside a fence, with its 1-based line number. */
function codeOf(text: string): { line: number; code: string }[] {
  const code: { line: number; code: string }[] = [];
  let fence: string | undefined;
  text.split("\n").forEach((source, index) => {
    const line = index + 1;
    const marker = /^\s*(```|~~~)/.exec(source)?.[1];
    if (marker !== undefined && (fence === undefined || fence === marker)) {
      fence = fence === undefined ? marker : undefined;
      return;
    }
    if (fence !== undefined) {
      code.push({ line, code: source });
      return;
    }
    for (const span of source.matchAll(/`([^`]+)`/g)) {
      code.push({ line, code: span[1] as string });
    }
  });
  return code;
}
