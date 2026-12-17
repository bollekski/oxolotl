import { el } from "../element.ts";
import { texts } from "../frame.ts";
import type { StartTarget } from "../start/model.ts";
import type { Actions } from "./actions.ts";
import type { Card, Lane } from "./model.ts";
import { planMove, type Situation } from "./moves.ts";

export type Talk = (target: StartTarget, opener: HTMLElement) => void;
const t = texts.board;
export function gestures(
  state: Situation,
  columns: Record<Lane, Card[]>,
  picked: Set<string>,
  actions: Actions,
  talk: Talk,
  announce: (message: string) => void,
  finish: () => void,
) {
  let source: { cards: Card[]; opener: HTMLElement; height: number } | null =
    null;
  const hints = new Map<Lane, HTMLElement>();
  const nodes = new Map<Card, HTMLElement>();
  function group(card: Card) {
    if (card.lane === "open" && picked.has(card.item.id))
      return columns.open.filter((c) => picked.has(c.item.id));
    if (card.lane === "active" && card.run)
      return [
        card,
        ...columns.active.filter((c) => c !== card && c.run === card.run),
      ];
    return [card];
  }
  function perform(cards: Card[], to: Lane, opener: HTMLElement) {
    const move = planMove(cards, to, state, t);
    if (move.kind === "stay") return;
    announce(move.text);
    switch (move.kind) {
      case "start":
        picked.clear();
        actions.begin(move.start);
        break;
      case "talk": {
        if (!cards[0]) throw new Error(t.reload);
        const { id, title } = cards[0].item;
        talk({ id, title, built: false, talk: "ready-for-human" }, opener);
        break;
      }
      case "merge":
        void actions.merge(move.run.runId);
        break;
    }
  }
  function clear() {
    for (const hint of hints.values()) hint.hidden = true;
  }
  /** Leaves a hole where each dragged card stood. */
  function lift(cards: Card[]) {
    for (const card of cards) {
      const node = nodes.get(card);
      if (node) node.dataset.lifted = "";
    }
  }
  function putDown() {
    for (const node of nodes.values()) delete node.dataset.lifted;
    source = null;
    clear();
  }
  function end() {
    putDown();
    finish();
  }
  function ticket(card: Card, node: HTMLElement, opener: HTMLElement) {
    nodes.set(card, node);
    node.draggable = true;
    node.addEventListener("dragstart", (event) => {
      const cards = group(card);
      const started = { cards, opener, height: node.offsetHeight };
      source = started;
      // The browser takes the picture under the pointer after this event, so the card empties later.
      requestAnimationFrame(() => {
        if (source === started) lift(cards);
      });
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(
          "text/plain",
          cards.map((c) => c.item.title).join(", "),
        );
      }
    });
    node.addEventListener("dragend", end);
    opener.setAttribute(
      "aria-keyshortcuts",
      "Shift+ArrowRight Shift+ArrowLeft Space Enter",
    );
    opener.addEventListener("keydown", (event) => {
      if (event.key === " " && card.lane === "open") {
        event.preventDefault();
        if (!event.repeat) {
          const id = card.item.id;
          if (picked.has(id)) picked.delete(id);
          else picked.add(id);
          announce(t.selected(picked.size));
          finish();
        }
        return;
      }
      if (!event.shiftKey || !["ArrowLeft", "ArrowRight"].includes(event.key))
        return;
      event.preventDefault();
      const lanes: Lane[] = ["open", "active", "done"];
      const to =
        lanes[lanes.indexOf(card.lane) + (event.key === "ArrowRight" ? 1 : -1)];
      if (to && !event.repeat) perform(group(card), to, opener);
    });
  }
  function lane(lane: Lane, node: HTMLElement) {
    const hint = el("div", "b-hint");
    hint.hidden = true;
    hints.set(lane, hint);
    node.append(hint);
    node.addEventListener("dragover", (event) => {
      if (!source) return;
      const move = planMove(source.cards, lane, state, t);
      if (move.kind !== "refused" && move.kind !== "stay")
        event.preventDefault();
      if (!hint.hidden && hint.textContent === move.text) return;
      clear();
      if (move.kind === "stay") return;
      hint.hidden = false;
      hint.className = move.kind === "refused" ? "b-hint b-refused" : "b-hint";
      hint.style.minHeight =
        move.kind === "refused" ? "" : `${source.height}px`;
      hint.textContent = move.text;
    });
    node.addEventListener("dragleave", (event) => {
      if (!node.contains(event.relatedTarget as Node | null))
        hint.hidden = true;
    });
    node.addEventListener("drop", (event) => {
      if (!source) return;
      event.preventDefault();
      const { cards, opener } = source;
      putDown();
      perform(cards, lane, opener);
      finish();
    });
  }
  return { lane, ticket, dragging: () => source !== null };
}
