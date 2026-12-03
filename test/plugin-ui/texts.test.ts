import { describe, expect, it } from "vitest";
import { de } from "../../src/host/plugin-ui/texts/de.ts";
import { en } from "../../src/host/plugin-ui/texts/en.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";

describe("textsFor", () => {
  it("picks German for a German locale", () => {
    expect(textsFor("de-DE")).toBe(de);
    expect(textsFor("de")).toBe(de);
  });

  it("falls back to English for a language without texts", () => {
    expect(textsFor("fr-FR")).toBe(en);
    expect(textsFor("en-US")).toBe(en);
  });
});
