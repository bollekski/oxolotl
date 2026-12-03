import { describe, expect, it } from "vitest";
import { parseMarkdown } from "../../src/host/plugin-ui/runs/markdown-model.ts";

describe("parseMarkdown", () => {
  it("reads headings, task lists with their notes, code and tables", () => {
    const blocks = parseMarkdown(
      "## Criteria\n\n- [x] Met `now`\n  - evidence: a test\n- [ ] Open\n\n```\nx = 1\n```\n\n| a | b |\n|---|---|\n",
    );
    expect(blocks.map((block) => block.kind)).toEqual([
      "heading",
      "list",
      "code",
      "table",
    ]);
    expect(blocks[1]).toMatchObject({
      items: [{ task: "done" }, { depth: 1, task: null }, { task: "open" }],
    });
  });

  it("keeps a link as its label and joins the lines of a paragraph", () => {
    expect(parseMarkdown("See [the spec](x.md)\nfirst.")).toEqual([
      {
        kind: "paragraph",
        inlines: [{ kind: "text", text: "See the spec first." }],
      },
    ]);
  });

  it("gives no block for a blank text", () => {
    expect(parseMarkdown(" \n\n")).toEqual([]);
  });
});
