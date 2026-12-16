import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import {
  hookEvents,
  runHooks,
} from "../../src/data/project-settings.contract/index.ts";

// The skill is the only description of hooks that reaches a user's project.
const file = "skills/oxo-operator/possibilities.md";
const text = readFileSync(join(import.meta.dirname, "../..", file), "utf8");

it("lists exactly the events a hook can name", () => {
  const listed = [...text.matchAll(/^\| `([a-z]+\.[a-z]+)` \|/gm)].map(
    ([, event]) => event,
  );
  expect(listed.toSorted()).toEqual(hookEvents.toSorted());
});

it("shows hooks that a run accepts", () => {
  const examples = [...text.matchAll(/```json\n([\s\S]*?)```/g)].flatMap(
    ([, json]) => runHooks(JSON.parse(json as string).hooks, file),
  );
  expect(examples.map(({ on }) => on)).toEqual([
    "feature.completed",
    "run.ended",
  ]);
});
