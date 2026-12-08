// The views of the pane in the order of the HTML editor's head (src/host/plugin-ui/editor-head.ts):
// the page Work with its views Map and List, then Runs, then Settings.

export const pages = [
  { page: "work", views: ["map", "list"] },
  { page: "runs", views: ["runs"] },
  { page: "settings", views: ["settings"] },
];

export const views = pages.flatMap(({ views }) => views);

/** The page that holds `view`. */
export function pageOf(view) {
  const found = pages.find(({ views }) => views.includes(view));
  if (found === undefined) throw new Error(`The pane has no view ${view}.`);
  return found.page;
}

/** The view `by` places after `view` in the order, wrapping at both ends. */
export function stepped(view, by) {
  const index = views.indexOf(view);
  if (index === -1) throw new Error(`The pane has no view ${view}.`);
  return views[(index + by + views.length) % views.length];
}

/**
 * The texts in the language of a POSIX locale such as `de_DE.UTF-8` or a BCP-47 tag such as
 * `de-DE`; English for a language the texts lack.
 */
export function textsIn(texts, locale) {
  const language = locale.split(/[-_.@]/)[0].toLowerCase();
  return Object.hasOwn(texts, language) ? texts[language] : texts.en;
}
