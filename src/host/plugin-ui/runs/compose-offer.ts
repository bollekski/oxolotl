// The left column of the dialog "Compose run": the search and the offer, one line per offer, a
// feature over its stories and bugs. What it shows comes from compose-model.ts.

import { button, el } from "../element.ts";
import { texts } from "../frame.ts";
import type { ComposeView, Offer } from "./compose-model.ts";

/** What a line and the search call in the dialog. */
type OfferActions = {
  /** A click on a line: its ids join the selection, or leave it when all were chosen. */
  choose: (ids: string[]) => void;
  search: (query: string) => void;
  /** The button "Read" of a line: shows the entry's text in the read view; the selection stays. */
  read: (id: string, title: string) => void;
};

/** The search text and the id the read view shows, null when it is closed. */
type OfferState = { query: string; reading: string | null };

const TONE = {
  quiet: "a-mark",
  accent: "a-mark accent",
  danger: "a-mark danger",
} as const;

const SVG_NS = "http://www.w3.org/2000/svg";

/** A page with lines, 16 px, in the text color. */
function pageIcon(): SVGElement {
  const icon = document.createElementNS(SVG_NS, "svg");
  icon.setAttribute("viewBox", "0 0 16 16");
  icon.setAttribute("width", "16");
  icon.setAttribute("height", "16");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute(
    "d",
    "M4 1.5h5.5L13 5v9.5H4zM9.5 1.5V5H13M6 8h5M6 10.5h5M6 13h3",
  );
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.2");
  path.setAttribute("stroke-linejoin", "round");
  icon.append(path);
  return icon;
}

/** "Read" beside the box's label, not in it: a press opens the text and leaves the selection alone. */
function readButton(
  offer: Offer,
  reading: string | null,
  act: OfferActions,
): HTMLButtonElement {
  const read = button(
    reading === offer.id ? "a-read-btn on" : "a-read-btn",
    () => act.read(offer.id, offer.title),
  );
  read.append(pageIcon());
  read.dataset.key = `read:${offer.id}`;
  read.setAttribute("aria-label", texts.compose.read.open(offer.title));
  read.title = texts.compose.read.open(offer.title);
  if (reading === offer.id) read.setAttribute("aria-current", "true");
  return read;
}

/** One offer on one line: box, title, its id on hover, its one mark and, but for a feature, "Read". */
function offerLine(
  offer: Offer,
  reading: string | null,
  act: OfferActions,
): HTMLElement {
  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = offer.chosen === "all";
  check.indeterminate = offer.chosen === "some";
  check.dataset.key = `offer:${offer.id}`;
  check.addEventListener("change", () => act.choose(offer.ids));
  const title = el("span", "a-line-title", offer.title);
  title.title = offer.title;
  const hit = el(
    "label",
    "a-offer-hit",
    check,
    title,
    el("span", "a-quiet", offer.id),
    el("span", "a-line-grow"),
    ...(offer.mark === null
      ? []
      : [el("span", TONE[offer.mark.tone], offer.mark.text)]),
  );
  const on = offer.chosen === "none" ? "" : " on";
  return el(
    "div",
    `a-line a-offer k-${offer.kind}${on}`,
    hit,
    ...(offer.kind === "parent" ? [] : [readButton(offer, reading, act)]),
  );
}

/** The search over the offer. Esc empties a filled field before it closes the dialog. */
function searchField(query: string, act: OfferActions): HTMLInputElement {
  const c = texts.compose;
  const input = document.createElement("input");
  input.type = "search";
  input.className = "a-search";
  input.value = query;
  input.placeholder = c.search;
  input.dataset.key = "search";
  input.setAttribute("aria-label", c.searchLabel);
  input.addEventListener("input", () => act.search(input.value));
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || input.value === "") return;
    event.stopPropagation();
    act.search("");
  });
  return input;
}

export function offerCol(
  view: ComposeView,
  state: OfferState,
  act: OfferActions,
): HTMLElement {
  const c = texts.compose;
  const search = searchField(state.query, act);
  const col = el(
    "section",
    "a-col a-offer-col",
    el("div", "a-search-bar", search),
  );
  col.setAttribute("aria-label", c.offerLabel);
  if (view.offerNote !== null) {
    const note = el("div", "a-offer-note", el("span", "", view.offerNote.text));
    if (view.offerNote.clear) {
      // The button goes with the note; the focus goes back to the search.
      const clear = button(
        "a-btn secondary sm",
        () => {
          search.focus();
          act.search("");
        },
        c.clearSearch,
      );
      clear.dataset.key = "clear-search";
      note.append(clear);
    }
    col.append(note);
  }
  for (const group of view.groups) {
    const head = el(
      "div",
      "a-group-head",
      el("span", "a-eyebrow", group.name),
      el("span", "a-num", String(group.count)),
    );
    const node = el(
      "div",
      "a-group",
      head,
      ...group.offers.map((offer) => offerLine(offer, state.reading, act)),
    );
    node.setAttribute("role", "group");
    node.setAttribute("aria-label", group.name);
    col.append(node);
  }
  return col;
}
