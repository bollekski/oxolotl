import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type ESTree, parseSync, Visitor } from "rolldown/utils";
import { expect, it } from "vitest";

// herdr redraws the whole window on every render of a mod, and runs the mod's script in an
// interpreter with a deadline per render; its AGENTS.md asks mods to animate natively and to keep
// timers for data (docs/herdr-facts.md, "Motion, floating lists and hover"). A timer that ticks
// faster than DATA_TIMER_MIN_MS paints frames from the script.

const mod = "src/host/herdr-app/mod";
const DATA_TIMER_MIN_MS = 1000;

type Sources = (file: string) => string;

function parsed(file: string, source: string): ESTree.Program {
  const { program, errors } = parseSync(file, source);
  if (errors.length > 0)
    throw new Error(
      `${file}: ${errors.map((error) => error.message).join("\n")}`,
    );
  return program;
}

/**
 * The module `specifier` of `file` names, as a path in the repo; null for a package. The mod's
 * `bridge/` is built from src/host/plugin-ui/native/ (rolldown.config.ts), so it reads that source.
 */
function moduleOf(file: string, specifier: string): string | null {
  if (!specifier.startsWith(".")) return null;
  const path = join(dirname(file), specifier).replaceAll("\\", "/");
  const bridged = /^src\/host\/herdr-app\/mod\/bridge\/([^/]+)\.js$/.exec(path);
  return bridged === null ? path : `src/host/plugin-ui/native/${bridged[1]}.ts`;
}

const nameOf = (node: ESTree.Node) =>
  node.type === "Identifier"
    ? node.name
    : node.type === "Literal"
      ? String(node.value)
      : null;

/** The value of `name` in `file`: a top-level `const`, or one imported or re-exported from a module of the repo. */
function constantOf(file: string, name: string, read: Sources): number | null {
  for (const node of parsed(file, read(file)).body) {
    const declaration =
      node.type === "ExportNamedDeclaration" ? node.declaration : node;
    if (
      declaration?.type === "VariableDeclaration" &&
      declaration.kind === "const"
    )
      for (const { id, init } of declaration.declarations)
        if (id.type === "Identifier" && id.name === name && init)
          return numberOf(file, init, read);
    if (node.type === "ImportDeclaration")
      for (const specifier of node.specifiers)
        if (
          specifier.type === "ImportSpecifier" &&
          specifier.local.name === name
        ) {
          const from = moduleOf(file, node.source.value);
          const imported = nameOf(specifier.imported);
          return from === null || imported === null
            ? null
            : constantOf(from, imported, read);
        }
    if (node.type === "ExportNamedDeclaration" && node.source)
      for (const specifier of node.specifiers)
        if (nameOf(specifier.exported) === name) {
          const from = moduleOf(file, node.source.value);
          const local = nameOf(specifier.local);
          return from === null || local === null
            ? null
            : constantOf(from, local, read);
        }
    if (node.type === "ExportAllDeclaration" && node.exported === null) {
      const from = moduleOf(file, node.source.value);
      const value = from === null ? null : constantOf(from, name, read);
      if (value !== null) return value;
    }
  }
  return null;
}

/** The number `node` stands for: a literal, a named constant or arithmetic of both; null if unknown. */
function numberOf(
  file: string,
  node: ESTree.Node,
  read: Sources,
): number | null {
  switch (node.type) {
    case "Literal":
      return typeof node.value === "number" ? node.value : null;
    case "Identifier":
      return constantOf(file, node.name, read);
    case "ParenthesizedExpression":
    case "TSAsExpression":
    case "TSSatisfiesExpression":
      return numberOf(file, node.expression, read);
    case "BinaryExpression": {
      if (node.left.type === "PrivateIdentifier") return null;
      const left = numberOf(file, node.left, read);
      const right = numberOf(file, node.right, read);
      if (left === null || right === null) return null;
      switch (node.operator) {
        case "*":
          return left * right;
        case "+":
          return left + right;
        case "-":
          return left - right;
        case "/":
          return left / right;
        default:
          return null;
      }
    }
    default:
      return null;
  }
}

const isTimerEvery = (callee: ESTree.Node) =>
  callee.type === "MemberExpression" &&
  !callee.computed &&
  callee.property.type === "Identifier" &&
  callee.property.name === "every" &&
  callee.object.type === "MemberExpression" &&
  !callee.object.computed &&
  callee.object.property.type === "Identifier" &&
  callee.object.property.name === "timer";

/** Every `cx.timer.every(ms, …)` of `file` that ticks faster than data needs, or whose interval it cannot read. */
function scriptFrames(file: string, read: Sources): string[] {
  const source = read(file);
  const violations: string[] = [];
  new Visitor({
    CallExpression(call) {
      if (!isTimerEvery(call.callee)) return;
      const line = source.slice(0, call.start).split("\n").length;
      const [interval] = call.arguments;
      const ms = interval === undefined ? null : numberOf(file, interval, read);
      if (ms === null)
        violations.push(
          `${file}:${line}: timer.every() takes an interval test/architecture/herdr-motion.test.ts cannot read. Give it a number or a top-level const.`,
        );
      else if (ms < DATA_TIMER_MIN_MS)
        violations.push(
          `${file}:${line}: timer.every(${ms}) paints frames from the script. Animate with .transition, .loop, .frames or .spin; keep timers for data, at least ${DATA_TIMER_MIN_MS} ms apart.`,
        );
    },
  }).visit(parsed(file, source));
  return violations;
}

const fixture =
  (files: Record<string, string>): Sources =>
  (file) => {
    const source = files[file];
    if (source === undefined) throw new Error(`fixture has no ${file}`);
    return source;
  };

it.each([
  [
    {
      "view.js":
        'import { FRAME_MS } from "./state.js";\ncx.timer.every(FRAME_MS, tick);',
      "state.js": "export const FRAME_MS = 40;",
    },
    [
      "view.js:2: timer.every(40) paints frames from the script. Animate with .transition, .loop, .frames or .spin; keep timers for data, at least 1000 ms apart.",
    ],
  ],
  [
    {
      "view.js":
        "const POLL_MS = 2 * 1000;\ncx.timer.every(POLL_MS, poll);\ncx.timer.every(90, spin);",
    },
    [
      "view.js:3: timer.every(90) paints frames from the script. Animate with .transition, .loop, .frames or .spin; keep timers for data, at least 1000 ms apart.",
    ],
  ],
  [
    { "view.js": "cx.timer.every(this.pace, poll);" },
    [
      "view.js:1: timer.every() takes an interval test/architecture/herdr-motion.test.ts cannot read. Give it a number or a top-level const.",
    ],
  ],
  [
    {
      "view.js":
        'import { PACE } from "pace-package";\ncx.timer.every(PACE, poll);',
    },
    [
      "view.js:2: timer.every() takes an interval test/architecture/herdr-motion.test.ts cannot read. Give it a number or a top-level const.",
    ],
  ],
])("reports a timer that paints frames in %j", (files, violations) => {
  expect(scriptFrames("view.js", fixture(files))).toEqual(violations);
});

it("keeps the herdr mod's timers for data and its motion native", () => {
  const files = readdirSync(mod, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.[cm]?js$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
  expect(files.length).toBeGreaterThan(0);
  const read: Sources = (file) => readFileSync(file, "utf8");
  const violations = files.flatMap((file) => scriptFrames(file, read));
  expect(violations, violations.join("\n")).toEqual([]);
});
