// Starts the script beside it on Windows, which runs no file by its `#!` line: `orca.exe` runs
// `orca` with node or sh, whichever the script's first line names, and passes on arguments,
// streams and exit code. test/windows-launcher/index.ts compiles it.
using System;
using System.Diagnostics;
using System.IO;

static class Launcher {
  static int Main() {
    string script = Path.ChangeExtension(Process.GetCurrentProcess().MainModule.FileName, null);
    string interpreter = File.ReadAllLines(script)[0].EndsWith("node") ? "node" : "sh";
    var start = new ProcessStartInfo(interpreter, "\"" + script + "\" " + Arguments());
    start.UseShellExecute = false;
    using (var child = Process.Start(start)) {
      child.WaitForExit();
      return child.ExitCode;
    }
  }

  // The arguments as the caller quoted them, without the program's own name.
  static string Arguments() {
    string line = Environment.CommandLine;
    int end = line.StartsWith("\"") ? line.IndexOf('"', 1) + 1 : line.IndexOf(' ');
    return end <= 0 ? "" : line.Substring(end).TrimStart();
  }
}
