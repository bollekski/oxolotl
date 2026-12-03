import { de } from "./de.ts";
import { en, type Texts } from "./en.ts";

export { type CheckFinding, en, messageOf, type Texts } from "./en.ts";

const textsByLanguage: ReadonlyMap<string, Texts> = new Map([
  ["de", de],
  ["en", en],
]);

/** The locale variables that name the language of messages, strongest first (POSIX). */
const localeVariables = ["LC_ALL", "LC_MESSAGES", "LANG"] as const;

/**
 * The texts in the language of the first non-empty locale variable, such as de for
 * de_DE.UTF-8; English when none is set or oxolotl has no texts in that language.
 */
export function textsFor(
  environment: Readonly<Record<string, string | undefined>>,
): Texts {
  const locale = localeVariables
    .map((name) => environment[name])
    .find((value) => value !== undefined && value !== "");
  if (locale === undefined) return en;
  const language = locale.replace(/[_.@].*$/, "");
  return textsByLanguage.get(language) ?? en;
}
