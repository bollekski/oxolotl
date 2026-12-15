import { configDefaults, defineConfig, mergeConfig } from "vitest/config";
import base from "./vitest.config.ts";

// The test set of the mutation run (stryker.config.json). It leaves out tests that cannot run on
// the instrumented sandbox and kill no mutant anyway:
// - test/architecture reads the source text, which the instrumentation rewrites.
// - test/cli/migrate.test.ts needs a directory symlink in its fixture the sandbox cannot copy; it
//   runs the built CLI in a subprocess.
// - test/scripts/release-tree.test.ts reads build/, which the sandbox leaves out, and HEAD.
export default mergeConfig(
  base,
  defineConfig({
    test: {
      exclude: [
        ...configDefaults.exclude,
        "test/architecture/**",
        "test/cli/migrate.test.ts",
        "test/scripts/release-tree.test.ts",
      ],
    },
  }),
);
