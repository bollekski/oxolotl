// Builds read-only DOM nodes from the blocks of markdown-model.ts. An entry's text only ever
// lands in `textContent`, never in `innerHTML`: a requirement cannot inject markup into the page.

import { el } from "../element.ts";
import { texts } from "../frame.ts";
import type { Block, Inline, ListItem } from "./markdown-model.ts";

function inlineNode(inline: Inline): Node {
  switch (inline.kind) {
    case "text":
      return document.createTextNode(inline.text);
    case "code":
      return el("code", "", inline.text);
    case "strong":
      return el("strong", "", inline.text);
  }
}

const inlines = (tag: string, runs: Inline[]) =>
  el(tag, "", ...runs.map(inlineNode));

/** A task box is a sign with its state as label: the read view changes nothing. */
function itemNode(item: ListItem): HTMLElement {
  const indent = (node: HTMLElement) => {
    if (item.depth > 0) node.style.marginLeft = `${item.depth * 20}px`;
    return node;
  };
  if (item.task === null) return indent(inlines("li", item.inlines));
  const read = texts.compose.read;
  const box = el(
    "span",
    `a-md-box${item.task === "done" ? " done" : ""}`,
    item.task === "done" ? "☑" : "☐",
  );
  box.setAttribute("role", "img");
  box.setAttribute(
    "aria-label",
    item.task === "done" ? read.taskDone : read.taskOpen,
  );
  return indent(el("li", "task", box, inlines("span", item.inlines)));
}

function tableNode(rows: Inline[][][]): HTMLElement {
  const body = rows.map((row) =>
    el("tr", "", ...row.map((cell) => inlines("td", cell))),
  );
  return el("table", "", el("tbody", "", ...body));
}

function blockNode(block: Block): HTMLElement {
  switch (block.kind) {
    case "heading":
      return inlines(`h${block.level}`, block.inlines);
    case "paragraph":
      return inlines("p", block.inlines);
    case "list":
      return el(block.ordered ? "ol" : "ul", "", ...block.items.map(itemNode));
    case "code":
      return el("pre", "", el("code", "", block.text));
    case "quote":
      return inlines("blockquote", block.inlines);
    case "rule":
      return el("hr", "");
    case "table":
      return tableNode(block.rows);
  }
}

/** The blocks as one read-only node. */
export function markdownNode(blocks: Block[]): HTMLElement {
  return el("div", "a-md", ...blocks.map(blockNode));
}
