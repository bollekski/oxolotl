// The views of the pane in the order of the HTML editor's head (src/host/plugin-ui/editor-head.ts):
// the page Work with its views List and Board, then Runs, then Settings with its section Pipelines, then
// Companion and the start dialog, which the HTML editor opens from its head's Start button. The HTML
// editor's Map is left out: herdr draws neither HTML nor transforms, and its field outran a
// render's time limit.
// Each view's module lies in views/ (ui.js, "How to add a native view").

export const pages = [
  { page: "work", views: ["list", "board"] },
  { page: "runs", views: ["runs"] },
  { page: "settings", views: ["settings", "pipelines"] },
  { page: "companion", views: ["companion"] },
  { page: "start", views: ["start"] },
];

export const views = pages.flatMap(({ views }) => views);

/** The text of each page's and each view's tab, from the text modules of the HTML views. */
const pageLabels = {
  work: (x) => x.shell.work,
  runs: (x) => x.runs.tab,
  settings: (x) => x.settings.tab,
  companion: (x) => x.companion.title,
  start: (x) => x.start.title,
};
const viewLabels = {
  list: (x) => x.views.list,
  board: (x) => x.views.board,
  runs: (x) => x.runs.tab,
  settings: (x) => x.settings.tab,
  pipelines: (x) => x.pipelines.tab,
  companion: (x) => x.companion.title,
  start: (x) => x.start.title,
};

/** The page that holds `view`. */
export function pageOf(view) {
  const found = pages.find(({ views }) => views.includes(view));
  if (found === undefined) throw new Error(`The pane has no view ${view}.`);
  return found.page;
}

/** The views of `page`; the head shows them as a second row when there are several. */
export function viewsOf(page) {
  const found = pages.find((entry) => entry.page === page);
  if (found === undefined) throw new Error(`The pane has no page ${page}.`);
  return found.views;
}

/** The label of a page's tab in the texts `x`. */
export function pageLabel(page, x) {
  return pageLabels[page](x);
}

/** The label of a view's tab and heading in the texts `x`. */
export function viewLabel(view, x) {
  return viewLabels[view](x);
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
