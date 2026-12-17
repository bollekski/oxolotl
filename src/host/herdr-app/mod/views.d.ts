// Types of views.js for the tests; the app loads the JavaScript only.

/** The part of the text modules that labels the pages and views. */
type Texts = {
  shell: { work: string };
  views: { list: string; board: string };
  runs: { tab: string };
  settings: { tab: string };
  pipelines: { tab: string };
  companion: { title: string };
  start: { title: string };
};

export type View =
  | "list"
  | "board"
  | "runs"
  | "settings"
  | "pipelines"
  | "companion"
  | "start";
export type Page = "work" | "runs" | "settings" | "companion" | "start";

export const pages: readonly { page: Page; views: View[] }[];
export const views: View[];
export function pageOf(view: string): Page;
export function viewsOf(page: string): View[];
export function pageLabel(page: Page, x: Texts): string;
export function viewLabel(view: View, x: Texts): string;
export function stepped(view: string, by: number): View;
export function textsIn<T>(texts: Record<string, T>, locale: string): T;
