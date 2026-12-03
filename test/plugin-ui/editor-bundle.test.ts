import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import config from "../../rolldown.config.ts";

describe("the editor Orca loads", () => {
  it("is the bundle of the editor's source", async () => {
    const manifest = JSON.parse(await readFile("orca-plugin.json", "utf8"));
    const [editor] = manifest.contributes.customEditors;
    const output = Array.isArray(config.output)
      ? config.output[0]
      : config.output;

    expect(config.input).toBe("src/host/plugin-ui/editor.ts");
    expect(editor.entry).toBe(output?.file);
  });
});
