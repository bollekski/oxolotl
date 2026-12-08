import { readFileSync } from "node:fs";
import { relative } from "node:path";
import * as product from "../../src/cross-cutting/product.model/index.ts";
import { display, listSourceFiles, toPosix } from "./imports.ts";

// Checks docs/components.md, section "Product name": only cross-cutting/product.model writes the
// product name or a name derived from it, and the files that cannot import the model match it.

const modelFolder = "cross-cutting/product.model/";

// Longest first, so a message names the derived path rather than the bare name inside it.
const productNames = [
  ...new Set([
    product.name,
    product.contextFile,
    product.configDir,
    product.pluginId,
    product.editorExtension,
    product.editorMarker,
  ]),
].sort((a, b) => b.length - a.length);

type Literal = { text: string; offset: number };

/** One message per string or template literal under sourceDir that holds a product name. */
export function findNameLiterals(sourceDir: string): string[] {
  return listSourceFiles(sourceDir)
    .filter(
      (path) => !toPosix(relative(sourceDir, path)).startsWith(modelFolder),
    )
    .flatMap((path) => {
      const source = readFileSync(path, "utf8");
      return literalsOf(source).flatMap((literal) => {
        const found = productNameIn(literal.text);
        if (found === undefined) return [];
        return [
          `${display(path)}:${lineOf(source, literal.offset)}: literal "${literal.text}" writes "${found}". Allowed: import it from ${modelFolder}`,
        ];
      });
    });
}

/**
 * Messages for every field of package.json that differs from the model. Its bins are the CLI and
 * one read hook per agent in `readHookAgents`, the files under src/host/read-hooks/.
 */
export function checkPackage(
  packageJson: unknown,
  readHookAgents: string[],
): string[] {
  const parsed = asRecord(packageJson, "package.json");
  const messages: string[] = [];
  if (parsed.name !== product.name) {
    messages.push(
      `package.json: name is ${JSON.stringify(parsed.name)}, product.model says "${product.name}"`,
    );
  }
  const binaries = Object.keys(asRecord(parsed.bin, "package.json bin")).sort();
  const expected = [
    product.cliName,
    product.activityHookBin,
    ...readHookAgents.map(product.readHookBinOf),
  ].sort();
  if (JSON.stringify(binaries) !== JSON.stringify(expected)) {
    messages.push(
      `package.json: bin names ${JSON.stringify(binaries)}, product.model says ${JSON.stringify(expected)}`,
    );
  }
  return messages;
}

/** Messages for every field of orca-plugin.json that differs from the model. */
export function checkManifest(manifest: unknown): string[] {
  const parsed = asRecord(manifest, "orca-plugin.json");
  const messages: string[] = [];
  if (parsed.id !== product.pluginId) {
    messages.push(
      `orca-plugin.json: id is ${JSON.stringify(parsed.id)}, product.model says pluginId "${product.pluginId}"`,
    );
  }
  if (parsed.name !== product.name) {
    messages.push(
      `orca-plugin.json: name is ${JSON.stringify(parsed.name)}, product.model says name "${product.name}"`,
    );
  }
  const extensions = editorExtensionsOf(parsed);
  if (
    JSON.stringify(extensions) !== JSON.stringify([[product.editorExtension]])
  ) {
    messages.push(
      `orca-plugin.json: the custom editor opens ${JSON.stringify(extensions)}, product.model says editorExtension "${product.editorExtension}"`,
    );
  }
  return messages;
}

function editorExtensionsOf(manifest: Record<string, unknown>): unknown {
  const contributes = manifest.contributes;
  if (typeof contributes !== "object" || contributes === null) return undefined;
  const editors = (contributes as Record<string, unknown>).customEditors;
  if (!Array.isArray(editors)) return undefined;
  return editors.map((editor: unknown) =>
    typeof editor === "object" && editor !== null
      ? (editor as Record<string, unknown>).extensions
      : undefined,
  );
}

export function readJson(path: string): Record<string, unknown> {
  return asRecord(JSON.parse(readFileSync(path, "utf8")), display(path));
}

function productNameIn(text: string): string | undefined {
  const lower = text.toLowerCase();
  return productNames.find((name) => lower.includes(name.toLowerCase()));
}

// The text of every string, template and regex literal outside comments. A template keeps its
// ${} expressions in its text, so a literal nested inside one counts as part of the template.
function literalsOf(source: string): Literal[] {
  const literals: Literal[] = [];
  scanCode(source, 0, literals);
  return literals;
}

// Collects the literals of the code from start into literals and returns the index where the code
// ends: the end of source, or right after an unmatched closing brace, which ends a template's ${}.
function scanCode(source: string, start: number, literals: Literal[]): number {
  let depth = 0;
  let previous = "";
  let index = start;
  while (index < source.length) {
    const char = source[index] as string;
    const pair = source.slice(index, index + 2);
    if (pair === "//") {
      index = endOf(source, "\n", index);
      continue;
    }
    if (pair === "/*") {
      index = endOf(source, "*/", index + 2) + 2;
      continue;
    }
    const end = literalEnd(source, index, previous);
    if (end !== undefined) {
      literals.push({ text: source.slice(index + 1, end - 1), offset: index });
      previous = char;
      index = end;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      if (depth === 0) return index + 1;
      depth -= 1;
    }
    if (!/\s/.test(char)) previous = char;
    index += 1;
  }
  return index;
}

// The index after the literal that starts at index, or undefined if none starts there.
function literalEnd(
  source: string,
  index: number,
  previous: string,
): number | undefined {
  const char = source[index];
  if (char === '"' || char === "'") return closingQuote(source, index);
  if (char === "`") return closingTemplate(source, index);
  // A slash starts a regex where no operand precedes it. After a keyword such as return it reads
  // as division; the check accepts that blind spot.
  if (
    char === "/" &&
    (previous === "" || "(,=:[!&|?{};+-*%<>~^".includes(previous))
  ) {
    return closingRegex(source, index);
  }
  return undefined;
}

function endOf(source: string, marker: string, from: number): number {
  const end = source.indexOf(marker, from);
  return end === -1 ? source.length : end;
}

function closingQuote(source: string, start: number): number {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length && source[index] !== quote) {
    index += source[index] === "\\" ? 2 : 1;
  }
  return index + 1;
}

function closingTemplate(source: string, start: number): number {
  let index = start + 1;
  while (index < source.length && source[index] !== "`") {
    if (source[index] === "\\") index += 2;
    else if (source.startsWith("${", index)) {
      index = scanCode(source, index + 2, []);
    } else index += 1;
  }
  return index + 1;
}

function closingRegex(source: string, start: number): number {
  let inClass = false;
  let index = start + 1;
  while (index < source.length && source[index] !== "\n") {
    const char = source[index];
    if (char === "\\") {
      index += 2;
      continue;
    }
    if (char === "/" && !inClass) return index + 1;
    if (char === "[") inClass = true;
    if (char === "]") inClass = false;
    index += 1;
  }
  return index;
}

function lineOf(source: string, offset: number): number {
  return source.slice(0, offset).split("\n").length;
}

function asRecord(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(
      `${what} is not a JSON object; fix the file before the name check can run`,
    );
  }
  return value as Record<string, unknown>;
}
