import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createMarkdownDocumentStore } from "../../src/data/document-store.markdown/index.ts";

const projectDir = join(import.meta.dirname, "../fixtures/basic");
const store = createMarkdownDocumentStore({ projectDir });

describe("document store", () => {
  it("resolves a path under docs/ to title and content without frontmatter", async () => {
    expect(await store.resolve("docs/brief.md")).toEqual({
      file: "docs/brief.md",
      title: "Brief",
      content: "# Brief\n\nWhat the project is for.\n",
    });
  });

  it("resolves ADR-NNNN to the decision with that number", async () => {
    expect(await store.resolve("ADR-0001")).toEqual({
      file: "docs/adr/0001-first-choice.md",
      title: "First choice",
      content: "# First choice\n\nWe chose the first option.\n",
    });
  });

  it("finds decisions by category and number across the configured documentation tree", async () => {
    const root = await mkdtemp(join(tmpdir(), "oxolotl-docs-"));
    try {
      await mkdir(join(root, "handbuch", "technik"), { recursive: true });
      await writeFile(join(root, "handbuch", "0002-notizen.md"), "# Notes\n");
      await writeFile(
        join(root, "handbuch", "ziel.md"),
        "---\nkind: north-star\n---\n# Ziel\n",
      );
      const decision = "---\ncategory: architecture\n---\n# Struktur\n";
      await writeFile(
        join(root, "handbuch", "technik", "0002-struktur.md"),
        decision,
      );
      const custom = createMarkdownDocumentStore({
        projectDir: root,
        docsFolder: async () => "handbuch",
      });
      expect(await custom.resolve("ADR-0002")).toMatchObject({
        file: "handbuch/technik/0002-struktur.md",
      });
      expect(await custom.resolve("handbuch/ziel.md")).toMatchObject({
        title: "Ziel",
      });
      expect(await custom.tags()).toEqual({
        kinds: new Set(["north-star"]),
        categories: new Set(["architecture"]),
      });
      await writeFile(join(root, "handbuch", "0002-duplicate.md"), decision);
      await expect(custom.resolve("ADR-0002")).rejects.toThrow(
        "share the number 0002",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("titles a document without H1 by its file name", async () => {
    expect((await store.resolve("docs/notes.md"))?.title).toBe("notes");
  });

  it("ignores a # line inside a code fence when it looks for the H1", async () => {
    expect((await store.resolve("docs/fenced.md"))?.title).toBe("fenced");
  });

  it("strips frontmatter behind a byte order mark that closes at the end of the file", async () => {
    expect((await store.resolve("docs/frontmatter-only.md"))?.content).toBe("");
  });

  it.each([
    "docs/missing.md",
    "ADR-0042",
    "docs/../package.json",
    "/etc/hostname",
    "README.md",
    "docs/adr",
    "adr-0001",
  ])("resolves %s to nothing", async (ref) => {
    expect(await store.resolve(ref)).toBeNull();
  });
});
