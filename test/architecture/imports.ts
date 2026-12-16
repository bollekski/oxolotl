import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

// Reads the import graph under a source folder and reports every reference that breaks the
// layers of ADR-0008 (docs/adr/0008-layers-and-components.md).

const layers = ["host", "logic", "data", "cross-cutting"] as const;
type Layer = (typeof layers)[number];
type UnitKind = "contract" | "model" | "implementation";

type Unit = {
  layer: Layer;
  folder: string;
  component: string;
  kind: UnitKind;
};

type Placement = { unit: Unit } | { problem: string };

type SourceFile = { path: string; relativePath: string; unit: Unit };

type SideReference = {
  from: string;
  to: string;
  file: string;
  specifier: string;
};

type ImportCheck = { messages: string[]; sideReference?: SideReference };

const layerDepth: Record<Exclude<Layer, "cross-cutting">, number> = {
  host: 0,
  logic: 1,
  data: 2,
};

const sourceExtensions = [".ts", ".mts", ".cts", ".tsx"];

// Common HTTP frameworks. A transport is an edge of the product and belongs to host.
const transportPackages =
  /^(?:(?:express|fastify|hono|koa|next)(?:\/|$)|@(?:nestjs|hapi|fastify|koa)\/)/;

// Composition roots, relative to the source folder.
const compositionRoots = [
  "host/cli/main.ts",
  "host/plugin-worker/main.ts",
  "host/composition/index.ts",
  "host/composition/hook-agent.ts",
  "host/runner/index.ts",
  "host/ui-composition/index.ts",
  "host/ui-composition/ui-services.ts",
  "host/ui-composition/local-ui.ts",
  "host/activity-hook/index.ts",
];

export const sideReferenceRule =
  "A component may reference another component of its own layer, in every layer, as long as the side references form no cycle. " +
  "Side references are allowed because otherwise each host would call work, pipeline and runner in turn and the CLI and the plugin worker would duplicate the flow; " +
  "a cycle is forbidden because it welds two components into one that can be neither tested nor replaced alone, while a one-way side reference keeps both apart (ADR-0008, Side references).";

/** Returns one message per violation; an empty list means the folder follows ADR-0008. */
export function findViolations(sourceDir: string): string[] {
  const root = resolve(sourceDir);
  const messages: string[] = [];
  const sideReferences: SideReference[] = [];
  for (const path of listSourceFiles(root)) {
    const relativePath = toPosix(relative(root, path));
    const placement = placementOf(relativePath);
    if ("problem" in placement) {
      messages.push(`${display(path)}: ${placement.problem}`);
      continue;
    }
    const file = { path, relativePath, unit: placement.unit };
    for (const reference of importsOf(readFileSync(path, "utf8"))) {
      const check = checkImport(root, file, reference);
      messages.push(...check.messages);
      if (check.sideReference) sideReferences.push(check.sideReference);
    }
  }
  return [...messages, ...findCycles(sideReferences)];
}

export function listSourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(path);
    return sourceExtensions.some((extension) => entry.name.endsWith(extension))
      ? [path]
      : [];
  });
}

function placementOf(relativePath: string): Placement {
  const [layer, folder, ...rest] = relativePath.split("/");
  if (!isLayer(layer)) {
    return {
      problem: `lies outside the layer folders. Allowed: src/<${layers.join("|")}>/<unit>/.`,
    };
  }
  if (folder === undefined || rest.length === 0) {
    return {
      problem: `lies outside a unit folder. Allowed: src/${layer}/<name>[.contract|.model|.<technique>]/index.ts.`,
    };
  }
  const [component, ...suffixes] = folder.split(".");
  const suffix = suffixes.at(-1);
  const kind: UnitKind =
    suffix === "contract"
      ? "contract"
      : suffix === "model"
        ? "model"
        : "implementation";
  return {
    unit: { layer, folder, component: `${layer}/${component}`, kind },
  };
}

function isLayer(value: string | undefined): value is Layer {
  return layers.some((layer) => layer === value);
}

/** Import specifiers of a module; a dynamic import without a string literal yields undefined. */
export function importsOf(source: string): (string | undefined)[] {
  const code = withoutComments(source);
  const staticImports = [
    /\b(?:import|export)\b[^;"'`]*?\bfrom\s*["']([^"']+)["']/g,
    /\bimport\s*["']([^"']+)["']/g,
  ].flatMap((pattern) => [...code.matchAll(pattern)].map((match) => match[1]));
  const dynamicImports = [
    ...code.matchAll(/\bimport\s*\(\s*(?:["']([^"']+)["']\s*\))?/g),
  ].map((match) => match[1]);
  return [...staticImports, ...dynamicImports];
}

// Blanks comments, the text of template literals and the quotes inside string literals, so import
// syntax inside any of them is not read as an import; a plain specifier string survives intact.
export function withoutComments(source: string): string {
  let code = "";
  let index = 0;
  while (index < source.length) {
    const char = source[index] as string;
    const pair = source.slice(index, index + 2);
    let end: number;
    if (pair === "//") {
      end = source.indexOf("\n", index);
      if (end === -1) end = source.length;
      code += " ";
    } else if (pair === "/*") {
      end = source.indexOf("*/", index + 2);
      end = end === -1 ? source.length : end + 2;
      code += " ";
    } else if (char === "`") {
      end = closingQuote(source, index);
      code += "``";
    } else if (char === '"' || char === "'") {
      end = closingQuote(source, index);
      code += `${char}${source.slice(index + 1, end - 1).replace(/["'`]/g, " ")}${char}`;
    } else {
      end = index + 1;
      code += char;
    }
    index = end;
  }
  return code;
}

function closingQuote(source: string, start: number): number {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length && source[index] !== quote) {
    index += source[index] === "\\" ? 2 : 1;
  }
  return index + 1;
}

function checkImport(
  root: string,
  file: SourceFile,
  specifier: string | undefined,
): ImportCheck {
  if (specifier === undefined) {
    return {
      messages: [
        `${display(file.path)}: dynamic import without a string literal cannot be checked. Allowed: import("<relative path or package>").`,
      ],
    };
  }
  const at = `${display(file.path)}: import "${specifier}"`;
  if (specifier.startsWith("/") || specifier.startsWith("#")) {
    return {
      messages: [
        `${at} is neither relative nor a package and cannot be checked. Allowed: a relative import of a unit's index.ts.`,
      ],
    };
  }
  if (!specifier.startsWith("."))
    return { messages: checkPackageImport(file, specifier, at) };

  const targetRelative = toPosix(
    relative(root, resolve(dirname(file.path), specifier)),
  );
  if (targetRelative.startsWith("..")) {
    return {
      messages: [
        `${at} leaves the source folder. Allowed: imports of units inside src/.`,
      ],
    };
  }
  const placement = placementOf(
    isUnitFolder(targetRelative)
      ? `${targetRelative}/index.ts`
      : targetRelative,
  );
  if ("problem" in placement) {
    return { messages: [`${at} points at a file that ${placement.problem}`] };
  }
  const target = placement.unit;
  if (target.layer === file.unit.layer && target.folder === file.unit.folder)
    return { messages: [] };

  const messages = [
    checkIndex(file, target, targetRelative),
    checkModel(file.unit, target),
    checkDirection(file, target),
    checkImplementation(file, target),
  ]
    .filter((problem) => problem !== undefined)
    .map((problem) => `${at} ${problem}`);
  const isSideReference =
    target.layer === file.unit.layer &&
    target.component !== file.unit.component;
  return {
    messages,
    sideReference: isSideReference
      ? {
          from: file.unit.component,
          to: target.component,
          file: display(file.path),
          specifier,
        }
      : undefined,
  };
}

function isUnitFolder(relativePath: string): boolean {
  const parts = relativePath.split("/");
  return parts.length === 2 && isLayer(parts[0]);
}

function checkIndex(
  file: SourceFile,
  target: Unit,
  targetRelative: string,
): string | undefined {
  const indexPath = `${target.layer}/${target.folder}/index.ts`;
  if (
    targetRelative === indexPath ||
    targetRelative === indexPath.replace(/\.ts$/, ".js")
  )
    return undefined;
  return `bypasses the folder of unit ${target.layer}/${target.folder}. Allowed: "${relativeSpecifier(file, indexPath)}".`;
}

function checkModel(source: Unit, target: Unit): string | undefined {
  if (source.kind !== "model") return undefined;
  return `makes the model ${source.layer}/${source.folder} reference ${target.layer}/${target.folder}. Allowed: a model references nothing.`;
}

function checkPackageImport(
  file: SourceFile,
  specifier: string,
  at: string,
): string[] {
  const { kind, layer, folder } = file.unit;
  if (kind === "implementation")
    return checkTransport(file.unit, specifier, at);
  const allowed =
    kind === "model"
      ? "a model references nothing"
      : "a contract imports only *.contract units and cross-cutting/*.model";
  return [
    `${at} brings a package or node: module into the ${kind} ${layer}/${folder}. Allowed: ${allowed}; move the technique into an implementation.`,
  ];
}

function checkTransport(unit: Unit, specifier: string, at: string): string[] {
  if (unit.layer === "host" || !transportPackages.test(specifier)) return [];
  return [
    `${at} brings an HTTP framework into ${unit.layer}/${unit.folder}. Allowed: a transport lives in host; logic and data stay callable without it.`,
  ];
}

function checkDirection(file: SourceFile, target: Unit): string | undefined {
  const source = file.unit;
  if (target.layer === "cross-cutting") return undefined;
  if (source.layer === "cross-cutting") {
    return `points from cross-cutting into ${target.layer}. Allowed: cross-cutting references only cross-cutting.`;
  }
  if (layerDepth[target.layer] < layerDepth[source.layer]) {
    return `points upward from ${source.layer} to ${target.layer}. Allowed: references point downward (host, logic, data), to cross-cutting, or sideways without a cycle.`;
  }
  if (
    source.layer === "host" &&
    target.layer === "data" &&
    !isCompositionRoot(file)
  ) {
    return `reaches from host into data outside a composition root. Allowed: host calls only logic/*.contract; only ${compositionRootList()} wires data.`;
  }
  return undefined;
}

function checkImplementation(
  file: SourceFile,
  target: Unit,
): string | undefined {
  if (target.kind !== "implementation" || isCompositionRoot(file))
    return undefined;
  return `imports the implementation ${target.layer}/${target.folder} outside a composition root. Allowed: import ${target.component}.contract; only ${compositionRootList()} imports implementations.`;
}

function isCompositionRoot(file: SourceFile): boolean {
  return compositionRoots.includes(file.relativePath);
}

function compositionRootList(): string {
  return compositionRoots.map((root) => `src/${root}`).join(", ");
}

function relativeSpecifier(file: SourceFile, targetRelative: string): string {
  const path = toPosix(relative(dirname(file.relativePath), targetRelative));
  return path.startsWith(".") ? path : `./${path}`;
}

function findCycles(sideReferences: SideReference[]): string[] {
  const edges = new Map<string, Set<string>>();
  for (const { from, to } of sideReferences) {
    edges.set(from, (edges.get(from) ?? new Set()).add(to));
  }
  return stronglyConnected(edges)
    .filter((members) => members.length > 1)
    .map((members) => {
      const ring = sideReferences
        .filter((ref) => members.includes(ref.from) && members.includes(ref.to))
        .map((ref) => `${ref.file}: import "${ref.specifier}"`);
      return `Side references form a cycle between ${members.join(", ")} (${ring.join("; ")}). Allowed: one-way side references. ${sideReferenceRule}`;
    });
}

// Tarjan's algorithm: every strongly connected component with more than one node is a cycle.
function stronglyConnected(edges: Map<string, Set<string>>): string[][] {
  const index = new Map<string, number>();
  const lowLink = new Map<string, number>();
  const stack: string[] = [];
  const components: string[][] = [];
  const visit = (node: string): void => {
    index.set(node, index.size);
    lowLink.set(node, index.get(node) as number);
    stack.push(node);
    for (const next of edges.get(node) ?? []) {
      if (!index.has(next)) {
        visit(next);
        lowLink.set(
          node,
          Math.min(lowLink.get(node) as number, lowLink.get(next) as number),
        );
      } else if (stack.includes(next)) {
        lowLink.set(
          node,
          Math.min(lowLink.get(node) as number, index.get(next) as number),
        );
      }
    }
    if (lowLink.get(node) === index.get(node)) {
      const members: string[] = [];
      let member: string | undefined;
      do {
        member = stack.pop();
        if (member === undefined)
          throw new Error(`Tarjan stack ran empty at ${node}`);
        members.push(member);
      } while (member !== node);
      components.push(members.sort());
    }
  };
  for (const node of [...edges.keys()].sort()) {
    if (!index.has(node)) visit(node);
  }
  return components;
}

export function toPosix(path: string): string {
  return path.split(sep).join("/");
}

export function display(path: string): string {
  return toPosix(relative(process.cwd(), path));
}
