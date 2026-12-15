import { de } from "./de.ts";
import { en, type Texts } from "./en.ts";

export type { Texts } from "./en.ts";

/** The texts for the host's UI language, a BCP-47 tag such as de-DE; English for any other. */
export function textsFor(locale: string): Texts {
  return locale.split("-")[0]?.toLowerCase() === "de" ? de : en;
}
