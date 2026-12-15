import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";

// The first sentence of the description in package.json is the slogan. The hosts read their
// listings as committed files, so each repeats it; what follows it describes oxolotl on that host.

const read = (path: string) =>
  readFile(new URL(`../../${path}`, import.meta.url), "utf8");

it.each(["orca-plugin.json", "RECIPE.md", "README.md"])(
  "%s carries the slogan of package.json",
  async (listing) => {
    const { description } = JSON.parse(await read("package.json"));
    const slogan = description.slice(0, description.indexOf(".") + 1);
    const withoutArticle = slogan.replace(/^An? /, "");

    expect(withoutArticle).not.toBe("");
    expect((await read(listing)).replace(/\s+/g, " ")).toContain(
      withoutArticle,
    );
  },
);
