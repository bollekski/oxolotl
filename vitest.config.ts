import { defineConfig } from "vitest/config";

// Tests run as in an Orca terminal, whatever terminal runs them; a test of another runner, or of no
// runner, sets the variables itself (src/host/cli/main.ts picks the runner from them).
const orcaTerminal = { ORCA_TERMINAL_HANDLE: "term_test", HC_TERMINAL_ID: "" };

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: ["test/build-cli.ts"],
    // The CLI speaks the user's language; tests other than test/cli/texts.test.ts expect English.
    env: { LC_ALL: "", LC_MESSAGES: "", LANG: "C.UTF-8", ...orcaTerminal },
  },
});
