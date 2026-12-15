import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { expect, it } from "vitest";
import { theme } from "../../src/host/plugin-ui/binding/theme.ts";

const root = "src/host/plugin-ui";
const views = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter(
    (entry) =>
      entry.isFile() &&
      !join(entry.parentPath, entry.name).startsWith(
        `${join(root, "binding")}${sep}`,
      ),
  )
  .map((entry) => join(entry.parentPath, entry.name));

it("keeps the host name and its CSS variables inside the editor binding", () => {
  expect(
    views.filter((path) => /orca/i.test(readFileSync(path, "utf8"))),
  ).toEqual([]);
});

it("maps every view color to its matching live host variable", () => {
  const colors = new Set(
    views.flatMap(
      (path) => readFileSync(path, "utf8").match(/--oxo-[\w-]+/g) ?? [],
    ),
  );
  for (const token of colors)
    expect(theme).toContain(
      `${token}: var(${token.replace("--oxo-", "--orca-")});`,
    );
});
