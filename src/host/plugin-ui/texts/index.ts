import { germanTexts } from "./de.ts";
import { englishTexts, type Texts } from "./en.ts";
import type { HostIdentity } from "./host.ts";

export type { Texts } from "./en.ts";
export type { HostIdentity } from "./host.ts";

/** The host's texts for its UI language, a BCP-47 tag such as de-DE; English for any other. */
export function textsFor(locale: string, host: HostIdentity): Texts {
  return locale.split("-")[0]?.toLowerCase() === "de"
    ? germanTexts(host)
    : englishTexts(host);
}
