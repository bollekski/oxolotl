import { execFileSync } from "node:child_process";
import { join } from "node:path";

// Builds the CLI once before all tests, so CLI tests run what users run.
export default function buildCli(): void {
  execFileSync("npm", ["run", "build", "--silent"], {
    cwd: join(import.meta.dirname, ".."),
    stdio: "inherit",
  });
}
