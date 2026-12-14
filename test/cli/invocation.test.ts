import { describe, expect, it } from "vitest";
import {
  cliMainUrl,
  ownInvocation,
  sourceInvocation,
} from "../../src/host/cli-invocation/index.ts";

describe("sourceInvocation", () => {
  it.each([
    {
      runtime: "/opt/Orca App/orca-ide",
      main: "file:///home/u/my%20plugins/src/host/cli/main.ts",
      command:
        'env ELECTRON_RUN_AS_NODE=1 "/opt/Orca App/orca-ide" "/home/u/my plugins/src/host/cli/main.ts"',
    },
    {
      runtime: String.raw`C:\Program Files\orca\Orca.exe`,
      main: "file:///D:/my%20plugins/src/host/cli/main.ts",
      command:
        'env ELECTRON_RUN_AS_NODE=1 "C:/Program Files/orca/Orca.exe" "D:/my plugins/src/host/cli/main.ts"',
    },
  ])("quotes both paths for $runtime", ({ runtime, main, command }) => {
    expect(sourceInvocation(runtime, new URL(main))).toBe(command);
  });

  it.each(["/opt/$HOME/orca-ide", "/opt/a\\b/orca-ide"])(
    "refuses shell syntax in %s",
    (path) => {
      expect(() => sourceInvocation(path, new URL("file:///main.ts"))).toThrow(
        `The path ${path} holds a quote, $, backtick or backslash`,
      );
    },
  );
});

describe("ownInvocation", () => {
  it("calls the sources with this process's runtime when the CLI runs from them", () => {
    expect(ownInvocation()).toBe(
      sourceInvocation(process.execPath, cliMainUrl),
    );
  });
});
