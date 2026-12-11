import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { editorMarker } from "../../cross-cutting/product.model/index.ts";

// The marker file whose opening shows the plugin's editor (product.model, editorMarker). `init`
// and a click on the plugin's status-bar item create it; empty, it means the project it lies in.

/** Creates the empty marker file in the project; an existing one stays as it is. */
export async function ensureEditorMarker(
  projectDir: string,
): Promise<string | null> {
  const path = join(projectDir, editorMarker);
  await mkdir(dirname(path), { recursive: true });
  try {
    await writeFile(path, "", { flag: "wx" });
    return editorMarker;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST")
      return null;
    throw error;
  }
}
