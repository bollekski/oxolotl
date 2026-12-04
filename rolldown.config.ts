// Bundles the editor into one module. Orca serves each module of an editor through its plugin
// protocol, about 18 ms apiece, and drops the editor's frame whenever its tab leaves the front:
// the 89 modules of src/host/plugin-ui took 1.7 s per new frame, the bundle about 0.1 s
// (docs/orca-facts.md, "Panels"). Orca loads an editor entry only as .ts or .tsx, so the bundle
// carries that extension; it holds plain JavaScript, which Orca's transpiler passes through.
import { readFileSync } from "node:fs";
import { defineConfig } from "rolldown";

const logo = readFileSync(new URL("./docs/brand/logo.png", import.meta.url));

export default defineConfig({
  input: "src/host/plugin-ui/editor.ts",
  transform: {
    define: {
      EDITOR_AXOLOTL_URL: JSON.stringify(
        `data:image/png;base64,${logo.toString("base64")}`,
      ),
    },
  },
  output: {
    file: "build/editor.ts",
    format: "esm",
    banner:
      "// Built by `npm run build:editor` from src/host/plugin-ui/editor.ts. Do not edit.",
  },
});
