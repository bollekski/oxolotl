import { expect, it } from "vitest";
import {
  browserLocale,
  browserTheme,
} from "../../src/host/plugin-ui/binding/preferences.ts";
import { listenAddress } from "../../src/host/ui-server/browser.ts";

it.each([
  ["browser", ["de-CH", "en"], "de"],
  ["browser", ["fr", "de"], "en"],
  ["en", ["de"], "en"],
  ["de", ["en"], "de"],
] as const)("uses %s with languages %j", (choice, languages, expected) => {
  expect(browserLocale(choice, languages)).toBe(expected);
});
it.each([
  ["system", true, "dark"],
  ["system", false, "light"],
  ["light", true, "light"],
  ["dark", false, "dark"],
] as const)("uses %s with dark mode %s", (choice, dark, expected) => {
  expect(browserTheme(choice, dark)).toBe(expected);
});
it.each(["10.0.0.5", "172.31.1.1", "192.168.3.4", "100.64.1.2", "fd00::1"])(
  "keeps the single private address %s",
  (address) => {
    expect(listenAddress(address)).toBe(address);
  },
);
it.each([
  "0.0.0.0",
  "::",
  "8.8.8.8",
  "172.32.0.1",
  "100.128.0.1",
  "example.com",
])("refuses binding to %s", (address) => {
  expect(() => listenAddress(address)).toThrow("--bind");
});
