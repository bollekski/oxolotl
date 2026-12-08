import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { editorBundle as config } from "../../rolldown.config.ts";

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

  it("embeds the approved PNG in the editor module", async () => {
    const [bundle, logo] = await Promise.all([
      readFile("build/editor.ts", "utf8"),
      readFile("docs/brand/logo.png"),
    ]);
    expect(
      bundle.includes(`data:image/png;base64,${logo.toString("base64")}`),
    ).toBe(true);
    expect(logo[25]).toBe(6); // PNG color type 6 carries a per-pixel alpha channel.
  });
});
