import type { Appearance } from "../../ui-facade.contract/index.ts";

export function browserLocale(
  language: Appearance["language"],
  languages: readonly string[],
) {
  if (language !== "browser") return language;
  return languages[0]?.toLowerCase().startsWith("de") ? "de" : "en";
}

export function browserTheme(theme: Appearance["theme"], dark: boolean) {
  return theme === "system" ? (dark ? "dark" : "light") : theme;
}
