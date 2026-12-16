import { join } from "node:path";
import { defineConfig } from "vitest/config";
import { emptyHome } from "./test/empty-home.ts";

// Tests run as in an Orca terminal, whatever terminal runs them; a test of another runner, or of no
// runner, sets the variables itself (src/host/cli/main.ts picks the runner from them).
const orcaTerminal = { ORCA_TERMINAL_HANDLE: "term_test", HC_TERMINAL_ID: "" };

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Tests that start the CLI run long when several sessions share the machine; vitest's default is 5 s.
    testTimeout: 30_000,
    globalSetup: ["test/build-cli.ts", "test/empty-home.ts"],
    // The CLI speaks the user's language; tests other than test/cli/texts.test.ts expect English.
    // The missing config folder keeps the developer's own settings, hooks among them, out of runs.
    env: {
      HOME: emptyHome,
      USERPROFILE: emptyHome,
      LOCALAPPDATA: join(emptyHome, "AppData", "Local"),
      LC_ALL: "",
      LC_MESSAGES: "",
      LANG: "C.UTF-8",
      XDG_CONFIG_HOME: join(import.meta.dirname, "test/no-user-config"),
      ...orcaTerminal,
    },
  },
});
