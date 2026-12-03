import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: ["test/build-cli.ts"],
    // The CLI speaks the user's language; tests other than test/cli/texts.test.ts expect English.
    env: { LC_ALL: "", LC_MESSAGES: "", LANG: "C.UTF-8" },
  },
});
