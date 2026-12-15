import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { modName } from "../../src/host/herdr-app/index.ts";
import { herdr } from "../../src/host/plugin-ui/binding/identity.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";

const en = textsFor("en", herdr);
const de = textsFor("de", herdr);

// Story portable-views/140: the herdr app's mod gallery reads a folder with RECIPE.md, preview.png
// and mods/<name>/; the repository root is that folder, so the listing is named after the
// repository (docs/herdr-facts.md, "Publishing a mod").

const root = (path: string) => new URL(`../../${path}`, import.meta.url);

describe("the gallery entry", () => {
  it("carries the recipe in the gallery's order, its preview and the mod's folder", async () => {
    const recipe = await readFile(root("RECIPE.md"), "utf8");

    expect(recipe.match(/^#.*|^!\[.*/gm)?.slice(0, 6)).toEqual([
      "# oxolotl",
      "![oxolotl](preview.png)",
      "## What you see",
      "## How it behaves",
      "## Built from",
      "## Watch out",
    ]);
    const preview = await readFile(root("preview.png"));
    expect(preview.subarray(1, 4).toString()).toBe("PNG");
    await expect(
      readFile(root(`mods/${modName}/main.js`), "utf8"),
    ).resolves.toContain("export default class");
  });

  it("shows its setup note with the English and German texts of the views", async () => {
    const { texts } = await import(root(`mods/${modName}/texts.js`).href);

    expect(texts).toEqual({ en: en.setupNote, de: de.setupNote });
  });
});
