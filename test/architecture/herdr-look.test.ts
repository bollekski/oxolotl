import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type ESTree, parseSync, Visitor } from "rolldown/utils";
import { expect, it } from "vitest";

const views = "src/host/herdr-app/mod/views";
const lengthMethod =
  /^(?:[hw]|(?:min_|max_)?(?:h|w|size)|(?:gap|border)(?:_[btlrxy])?|[mp][btlrxy]?|inset|left|right|top|bottom|flex_basis|line_height|text_size|rounded(?:_[btlr]|_[bt][lr])?)$/;

function isNumberLiteral(node: ESTree.Argument): boolean {
  if (node.type === "UnaryExpression" && ["+", "-"].includes(node.operator))
    return (
      node.argument.type === "Literal" &&
      typeof node.argument.value === "number"
    );
  return node.type === "Literal" && typeof node.value === "number";
}

function literalLengths(file: string, source: string): string[] {
  const { program, errors } = parseSync(file, source);
  if (errors.length > 0)
    throw new Error(
      `${file}: ${errors.map((error) => error.message).join("\n")}`,
    );
  const violations: string[] = [];
  new Visitor({
    CallExpression({ callee, arguments: args }) {
      if (callee.type !== "MemberExpression") return;
      const property = callee.property;
      const method =
        !callee.computed && property.type === "Identifier"
          ? property.name
          : property.type === "Literal"
            ? property.value
            : null;
      if (typeof method !== "string" || !lengthMethod.test(method)) return;
      for (const arg of args.filter(isNumberLiteral)) {
        const line = source.slice(0, arg.start).split("\n").length;
        violations.push(
          `${file}:${line}: ${method}() takes a number literal. Use a named length from ui.js.`,
        );
      }
    },
  }).visit(program);
  return violations;
}

it("reports the file and literal line of an unscaled Herdr length", () => {
  expect(
    literalLengths(
      "view.js",
      "div().w(\n -3).rounded(radius.sm).text_size(12);",
    ),
  ).toEqual([
    "view.js:2: text_size() takes a number literal. Use a named length from ui.js.",
    "view.js:2: w() takes a number literal. Use a named length from ui.js.",
  ]);
});

it("takes Herdr view lengths from named values", () => {
  const files = readdirSync(views, {
    recursive: true,
    withFileTypes: true,
  }).filter(
    (entry) =>
      entry.isFile() && /\.(?:[cm]?js|jsx|[cm]?ts|tsx)$/.test(entry.name),
  );
  expect(files.length).toBeGreaterThan(0);
  const violations = files.flatMap((entry) => {
    const file = join(entry.parentPath, entry.name);
    return literalLengths(file, readFileSync(file, "utf8"));
  });
  expect(violations, violations.join("\n")).toEqual([]);
});
