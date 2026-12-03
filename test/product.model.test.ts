import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as product from "../src/cross-cutting/product.model/index.ts";

// Values from docs/components.md, section "Product name".
describe("product.model", () => {
  it("exports the product name and the names derived from it", () => {
    expect(product.name).toBe("oxolotl");
    expect(product.cliName).toBe("oxo");
    expect(product.contextFile).toBe(".oxolotl/oxolotl.json");
    expect(product.configDir).toBe(".oxolotl/");
    expect(product.pluginId).toBe("oxolotl");
    expect(product.editorExtension).toBe(".oxo");
    expect(product.editorMarker).toBe(".oxolotl/plugin.oxo");
  });

  it("is the id Orca installs the plugin under", () => {
    const manifest = JSON.parse(
      readFileSync(join(import.meta.dirname, "../orca-plugin.json"), "utf8"),
    );
    expect(manifest.id).toBe(product.pluginId);
  });
});
