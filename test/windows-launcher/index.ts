import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// Tests put scripts with a `#!` line on PATH in place of real CLIs. Windows runs only a program,
// so there each script gets a launcher of its name beside it.

const root = join(import.meta.dirname, "../..");
const launcher = join(root, "node_modules/.cache/test-launcher/launcher.exe");
const committedScripts = [
  "test/fake-orca/orca",
  "test/fake-hc/hc",
  "test/fake-herdr-app/herdr-app",
];

/** Once before all tests: compiles the launcher and puts it beside the committed scripts. */
export function prepareLaunchers(): void {
  if (process.platform !== "win32") return;
  mkdirSync(dirname(launcher), { recursive: true });
  const windows = process.env.SystemRoot;
  if (windows === undefined)
    throw new Error(
      "SystemRoot is not set, so the C# compiler of Windows cannot be found. Set it to the Windows folder.",
    );
  execFileSync(
    join(windows, "Microsoft.NET/Framework64/v4.0.30319/csc.exe"),
    ["/nologo", `/out:${launcher}`, join(import.meta.dirname, "launcher.cs")],
    { stdio: "inherit" },
  );
  for (const script of committedScripts) addLauncher(join(root, script));
}

/** Writes a script that starts with a `#!` line for node or sh and can be run by its path. */
export function writeExecutable(path: string, script: string): void {
  writeFileSync(path, script, { mode: 0o755 });
  if (process.platform === "win32") addLauncher(path);
}

function addLauncher(script: string): void {
  copyFileSync(launcher, `${script}.exe`);
}
