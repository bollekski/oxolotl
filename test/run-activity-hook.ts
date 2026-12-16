import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { homeEnv } from "./user-home.ts";

/** The built activity hook (test/build-cli.ts). */
export const activityHook = join(
  import.meta.dirname,
  "../dist/host/activity-hook/index.js",
);

/** The environment of an agent whose home is `home`, with the runner's variables `env`. */
export const agentEnv = (home: string, env: Record<string, string>) => ({
  PATH: process.env.PATH ?? "",
  ...homeEnv(home),
  ...env,
});

/**
 * Runs the hook as an agent does after a tool call, with `input` on stdin. The test goes on
 * meanwhile, so a follower in its process can read the report.
 */
export async function runActivityHook(
  input: string,
  home: string,
  env: Record<string, string>,
) {
  const hook = spawn(process.execPath, [activityHook], {
    env: agentEnv(home, env),
  });
  hook.stdin.end(input);
  const [stdout, stderr, [exitCode]] = await Promise.all([
    text(hook.stdout),
    text(hook.stderr),
    once(hook, "close"),
  ]);
  return { stdout, stderr, exitCode };
}
