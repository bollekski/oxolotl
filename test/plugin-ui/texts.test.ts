import { describe, expect, it } from "vitest";
import {
  browser,
  herdr,
  orca,
} from "../../src/host/plugin-ui/binding/identity.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";

describe("textsFor", () => {
  it.each([
    ["de-DE", "Läufe"],
    ["de", "Läufe"],
    ["fr-FR", "Runs"],
    ["en-US", "Runs"],
  ])("picks the language of locale %s, else English", (locale, tab) => {
    expect(textsFor(locale, orca).runs.tab).toBe(tab);
  });

  it.each([
    [
      "en",
      orca,
      "The setting agent is no text. Correct it in Orca under Settings › Plugins › oxolotl.",
    ],
    [
      "en",
      herdr,
      "The setting agent is no text. Correct it in settings.json in oxolotl's folder of your user configuration.",
    ],
    [
      "de",
      browser,
      "Die Einstellung agent ist kein Text. Korrigiere sie in settings.json im Ordner oxolotl deiner Benutzerkonfiguration.",
    ],
  ])("names the place of the settings in %s for %o", (locale, host, text) => {
    expect(
      textsFor(locale, host).requirements.settingFault.notText("agent"),
    ).toBe(text);
  });

  it.each([
    [orca, "Orca shows no workspace.", "Orca unreadable"],
    [herdr, "herdr shows no workspace.", "Runner unreadable"],
    [browser, "oxo ui shows no workspace.", "Runner unreadable"],
  ])("names host and runner for %o", (host, workspace, run) => {
    const texts = textsFor("en", host);
    expect(texts.noFocusedWorkspace).toBe(workspace);
    expect(texts.runs.state.unreadable).toBe(run);
  });
});
