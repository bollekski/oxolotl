import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const src = join(import.meta.dirname, "../../src");

// The one place that turns an absolute path into a path relative to the project.
const converter = join("host", "cli", "debts.ts");

/**
 * A path relative to the project is recorded, compared and shown, so it has `/` on every
 * platform. `sep` and `relative` of node:path bring the platform's separator into such a path,
 * and a default or namespace import would hide them.
 */
it("src/ builds no path relative to the project with the platform's separator", () => {
  const found = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts") && file !== converter)
    .filter((file) => bringsSeparator(readFileSync(join(src, file), "utf8")))
    .map(
      (file) =>
        `src/${file}: takes sep, relative or all of node:path. Write a path relative to the project as \`\${folder}/\${name}\`, and join it to the project folder only to open the file.`,
    );
  expect(found).toEqual([]);
});

it.each([
  ['import { join, sep } from "node:path";', true],
  ['import {\n  join,\n  relative,\n} from "node:path";', true],
  ['import path from "node:path";', true],
  ['import * as path from "path";', true],
  ['import { join } from "node:path";', false],
  ['import { relative } from "./motion.ts";', false],
])("reads %j as bringing the separator: %s", (code, brings) => {
  expect(bringsSeparator(code)).toBe(brings);
});

function bringsSeparator(code: string): boolean {
  return [
    ...code.matchAll(/^import\s+([^;"']+?)\s+from\s+["'](?:node:)?path["']/gm),
  ].some(
    ([, names = ""]) =>
      !names.startsWith("{") || /\b(?:sep|relative)\b/.test(names),
  );
}
