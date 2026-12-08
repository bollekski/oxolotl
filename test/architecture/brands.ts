import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { display, listSourceFiles, toPosix } from "./imports.ts";

// Technology neutrality (AGENTS.md): a product, vendor or technique appears only in the adapter
// that binds it. Host is that edge; below it, any implementation folder <name>.<technique>/,
// because an adapter also names the products it maps (runner.orca names the agents it starts).

/** Products and vendors oxolotl binds or may bind; add one before its first adapter. */
export const vendorBrands = [
  "orca",
  "herdr",
  "claude",
  "anthropic",
  "codex",
  "openai",
  "agy",
  "gemini",
  "copilot",
  "github",
  "mattpocock",
];

const rule =
  'a contract, a model and the logic name the capability (AGENTS.md, "Technology neutrality")';

type SourceFile = { path: string; layer: string; folder: string };

/** One message per brand named outside its adapter under a source folder. */
export function findBrandViolations(sourceDir: string): string[] {
  const root = resolve(sourceDir);
  const files = listSourceFiles(root).map((path) => sourceFileOf(root, path));
  const techniques = files.flatMap((file) => techniqueOf(file.folder) ?? []);
  const contractBrands = [...new Set([...vendorBrands, ...techniques])];
  return files.flatMap((file) =>
    misplaced(
      file,
      kindOf(file.folder) === "contract" ? contractBrands : vendorBrands,
    ),
  );
}

/** One message per line of a document that names a vendor brand. */
export function findBrandsInDocument(path: string): string[] {
  return readFileSync(path, "utf8")
    .split("\n")
    .flatMap((line, index) =>
      brandsIn(line, vendorBrands).map(
        (brand) =>
          `${display(path)}:${index + 1}: names "${brand}". Allowed: concepts named by capability; the brand belongs to docs/components.md or the facts file of its adapter.`,
      ),
    );
}

function sourceFileOf(root: string, path: string): SourceFile {
  const [layer, folder] = toPosix(relative(root, path)).split("/");
  if (layer === undefined || folder === undefined) {
    throw new Error(
      `${display(path)} lies outside a unit folder; layers.test.ts names the allowed place.`,
    );
  }
  return { path, layer, folder };
}

function kindOf(folder: string): string | undefined {
  const parts = folder.split(".");
  return parts.length > 1 ? parts.at(-1) : undefined;
}

function techniqueOf(folder: string): string | undefined {
  const suffix = kindOf(folder);
  return suffix === "contract" || suffix === "model" ? undefined : suffix;
}

function misplaced(file: SourceFile, brands: string[]): string[] {
  if (file.layer === "host" || techniqueOf(file.folder) !== undefined) {
    return [];
  }
  return brandsIn(readFileSync(file.path, "utf8"), brands).map(
    (brand) =>
      `${display(file.path)}: names "${brand}" outside an implementation. Allowed: "${brand}" in host or in an implementation folder src/<layer>/<name>.<technique>/, such as <name>.${brand}/; ${rule}.`,
  );
}

/** Brands spelled by one identifier or by a run of its words: askClaude, OpenAIClient, orca_2. */
export function brandsIn(text: string, brands: string[]): string[] {
  const names = new Set(
    [...text.matchAll(/[A-Za-z0-9]+/g)].flatMap(([identifier]) =>
      wordRuns(wordsOf(identifier)),
    ),
  );
  return brands.filter((brand) => names.has(brand));
}

/** Splits an identifier at case changes and digits: ORCAClient is ORCA and Client. */
function wordsOf(identifier: string): string[] {
  return [...identifier.matchAll(/[A-Z]+(?![a-z])|[A-Z]?[a-z]+|[0-9]+/g)].map(
    ([word]) => word.toLowerCase(),
  );
}

/** Every run of consecutive words, joined: open, ai and openai for Open AI. */
function wordRuns(words: string[]): string[] {
  const runs: string[] = [];
  for (let start = 0; start < words.length; start++) {
    for (let end = start + 1; end <= words.length; end++) {
      runs.push(words.slice(start, end).join(""));
    }
  }
  return runs;
}
