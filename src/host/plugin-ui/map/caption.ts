// What a star of the map says in words, the same in the HTML map (svg.ts) and in the herdr app
// mod's map (src/host/herdr-app/mod/views/map-field.js): its label, the facts its shape shows only by
// look, and the detail line below its label.
import type { Delivery } from "../../../logic/work.contract/index.ts";
import type { Texts } from "../texts/en.ts";
import type { Star } from "./model.ts";

/** The texts a caption takes its words from: the editor's `texts` or the mod's texts of the user's language. */
type Words = Pick<Texts, "map">;

/** A delivery past `open`: the deliveries a star carries a mark for. */
export type MarkedDelivery = Exclude<Delivery, "open">;

/** The delivery a star carries a mark for, or null for a star without delivery or still `open`. */
export function markedDelivery(star: Star): MarkedDelivery | null {
  return star.delivery === null || star.delivery === "open"
    ? null
    : star.delivery;
}

/** Titles longer than this end in `texts.map.cut`. */
const TITLE_MAX = 34;

export function shorten(text: string, words: Words): string {
  return text.length > TITLE_MAX
    ? `${text.slice(0, TITLE_MAX - 1)}${words.map.cut}`
    : text;
}

/**
 * `label`: the text below the star, a guest's id or the shortened title. `facts`: what the star's
 * shape tells only by look, in words: a delivery past `open`, "blocked", a door's ring. `detail`:
 * the line below the label, the id and the facts; a guest's label already is its id.
 */
export type StarCaption = { label: string; facts: string[]; detail: string[] };

export function starCaption(star: Star, words: Words): StarCaption {
  const marked = markedDelivery(star);
  const facts = [
    ...(marked === null ? [] : [words.map.deliveries[marked]]),
    ...(star.state === "blocked" ? [words.map.node.states.blocked] : []),
    ...(star.ring === null
      ? []
      : [words.map.ring(star.ring.done, star.ring.total)]),
  ];
  return {
    label: star.guest ? star.id : shorten(star.title, words),
    facts,
    detail: star.guest ? facts : [star.id, ...facts],
  };
}
