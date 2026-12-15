// The texts of the herdr app mod's pane and of every view, in every language of the text modules. Bundled into the
// mod's bridge/texts.js; the views use the sections of their HTML views.
import { herdr } from "../binding/identity.ts";
import { germanTexts } from "../texts/de.ts";
import { englishTexts } from "../texts/en.ts";

export const texts = { en: englishTexts(herdr), de: germanTexts(herdr) };
