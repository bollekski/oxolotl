import { describe, expect, it } from "vitest";
import {
  cliMainUrl,
  ownInvocation,
  sourceInvocation,
} from "../../src/host/cli-invocation/index.ts";

describe("sourceInvocation", () => {
  it("runs the CLI's sources with the runtime, both paths in double quotes", () => {
    expect(
      sourceInvocation(
        "/opt/Orca App/orca-ide",
        new URL("file:///home/u/my%20plugins/src/host/cli/main.ts"),
      ),
    ).toBe(
      'env ELECTRON_RUN_AS_NODE=1 "/opt/Orca App/orca-ide" "/home/u/my plugins/src/host/cli/main.ts"',
    );
  });

  it("refuses a path the shell still reads inside double quotes", () => {
    expect(() => sourceInvocation("/opt/$HOME/orca-ide", cliMainUrl)).toThrow(
      /\/opt\/\$HOME\/orca-ide holds a quote, \$, backtick or backslash/,
    );
  });
});

describe("ownInvocation", () => {
  it("calls the sources with this process's runtime when the CLI runs from them", () => {
    expect(ownInvocation()).toBe(
      sourceInvocation(process.execPath, cliMainUrl),
    );
  });
});
