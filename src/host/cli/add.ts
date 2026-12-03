import {
  debtSizes,
  debtTriggers,
  dispositions,
  type NewRecord,
} from "../../logic/work.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// `add`: the arguments and stdin as a new record, and its output. The JSON is the versioned
// contract of docs/cli-json.md (ADR-0009).

const addSchemaVersion = 1;

const itemTypes = ["epic", "feature", "story", "bug"] as const;

/** What `add` reads besides type and name; a list option given no time is empty. */
type AddOptions = {
  parent?: string;
  "blocked-by"?: string[];
  skill?: string;
  refs?: string[];
  disposition?: string;
  trigger?: string[];
  paths?: string[];
  area?: string;
  size?: string;
};

const itemOnly = ["parent", "blocked-by", "disposition", "skill"] as const;
const debtOnly = ["trigger", "paths", "area", "size"] as const;

/**
 * The record the arguments describe, with the title and body read from stdin. Throws with the
 * reason for an unknown type or value and for an option the type does not carry.
 */
export function parseAddRequest(
  type: string,
  name: string | null,
  options: AddOptions,
  work: { title: string; body: string[] },
): NewRecord {
  const text = { name, ...work, refs: options.refs ?? [] };
  if (type === "debt") {
    rejectOptions(type, options, itemOnly);
    return {
      ...text,
      type,
      trigger: (options.trigger ?? []).map((value) =>
        oneOf("trigger", value, debtTriggers),
      ),
      paths: options.paths ?? [],
      area: options.area ?? null,
      size: optional("size", options.size, debtSizes),
    };
  }
  const itemType = itemTypes.find((candidate) => candidate === type);
  if (itemType === undefined) {
    throw new Error(
      `The type ${JSON.stringify(type)} is unknown. Give one of ${[...itemTypes, "debt"].join(", ")}; a todo comes from todo add.`,
    );
  }
  rejectOptions(itemType, options, debtOnly);
  return {
    ...text,
    type: itemType,
    parent: options.parent ?? null,
    blockedBy: options["blocked-by"] ?? [],
    ...(options.skill === undefined ? {} : { skill: options.skill }),
    disposition: optional("disposition", options.disposition, dispositions),
  };
}

function rejectOptions(
  type: string,
  options: AddOptions,
  names: readonly (keyof AddOptions)[],
): void {
  const given = names.filter((name) => options[name] !== undefined);
  if (given.length > 0) {
    throw new Error(
      `A ${type} carries no ${given.map((name) => `--${name}`).join(", ")}. Drop them, or add another type.`,
    );
  }
}

function optional<T extends string>(
  name: string,
  value: string | undefined,
  known: readonly T[],
): T | null {
  return value === undefined ? null : oneOf(name, value, known);
}

function oneOf<T extends string>(
  name: string,
  value: string,
  known: readonly T[],
): T {
  const match = known.find((candidate) => candidate === value);
  if (match === undefined) {
    throw new Error(
      `The ${name} ${JSON.stringify(value)} is unknown. Give one of ${known.join(", ")}.`,
    );
  }
  return match;
}

export function renderAddJson(id: string, type: NewRecord["type"]): string {
  return `${JSON.stringify({ schemaVersion: addSchemaVersion, id, type }, null, 2)}\n`;
}

export function renderAddLine(id: string, texts: Texts): string {
  return `${texts.added(id)}\n`;
}
