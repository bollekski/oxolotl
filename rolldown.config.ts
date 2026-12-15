// Bundles the editor into one module. Orca serves each module of an editor through its plugin
// protocol, about 18 ms apiece, and drops the editor's frame whenever its tab leaves the front:
// the 89 modules of src/host/plugin-ui took 1.7 s per new frame, the bundle about 0.1 s
// (docs/orca-facts.md, "Panels"). Orca loads an editor entry only as .ts or .tsx, so the bundle
// carries that extension; it holds plain JavaScript, which Orca's transpiler passes through.
//
// Bundles each file of src/host/plugin-ui/native/ for the herdr app's mod, which loads JavaScript
// only: the text modules and the views' models (docs/herdr-facts.md, "oxolotl's tab").
import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { defineConfig } from "rolldown";

const logo = readFileSync(new URL("./docs/brand/logo.png", import.meta.url));

const bridge = "src/host/plugin-ui/native";

export const editorBundle = defineConfig({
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

export const bridgeBundle = defineConfig({
  input: Object.fromEntries(
    readdirSync(bridge)
      .filter((file) => file.endsWith(".ts"))
      .map((file) => [basename(file, ".ts"), `${bridge}/${file}`]),
  ),
  output: {
    dir: "build/herdr-mod",
    format: "esm",
    entryFileNames: "[name].js",
    chunkFileNames: "shared-[hash].js",
    banner: `// Built by \`npm run build:editor\` from ${bridge}/. Do not edit.`,
  },
});

const colors = readFileSync(
  new URL("./docs/designs/orca-themes.css", import.meta.url),
  "utf8",
)
  .split('[data-theme="mo-light"]')[0]
  ?.replaceAll("orca-", "oxo-");
const browserBundle = defineConfig({
  input: "src/host/plugin-ui/browser.ts",
  transform: {
    define: {
      ...editorBundle.transform?.define,
      BROWSER_COLORS: JSON.stringify(colors),
    },
  },
  output: { file: "build/browser.js", format: "esm" },
});
export default [editorBundle, browserBundle, bridgeBundle];
