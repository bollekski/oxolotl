// Types of views.js for the tests; the app loads the JavaScript only.

export type View = "map" | "list" | "runs" | "settings";
export type Page = "work" | "runs" | "settings";

export const pages: readonly { page: Page; views: View[] }[];
export const views: View[];
export function pageOf(view: string): Page;
export function stepped(view: string, by: number): View;
export function textsIn<T>(texts: Record<string, T>, locale: string): T;
