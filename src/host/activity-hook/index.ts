#!/usr/bin/env node
// Activity hook of every agent that runs hooks (docs/components.md, "agent hooks"): the agent runs
// it after each tool call with the call as JSON on stdin, `tool_input` holding the input in the
// agent's own shape. It reports the input for the terminal the agent runs in, which the runner
// names in the environment, to the agent activity a host follows for the map. Any failure leaves
// the agent's turn alone: it exits 0, prints nothing on stdout and names the reason on stderr.
// A composition root of its own, so it loads no more than the agent activity.
import { homedir } from "node:os";
import { createSocketAgentActivity } from "../../logic/agent-activity.socket/index.ts";
import { activityFolder } from "../ui-state.json/index.ts";

/**
 * The variables in which a runner names the terminal of the agent: Orca's terminal handle, the
 * herdr app's terminal address; each as the runner's session observation names the terminal.
 */
const terminalVariables = ["HC_TERMINAL_ID", "ORCA_TERMINAL_HANDLE"];

function terminalOf(env: NodeJS.ProcessEnv): string {
  for (const variable of terminalVariables) {
    const terminal = env[variable];
    if (terminal !== undefined && terminal !== "") return terminal;
  }
  throw new Error(
    `the agent runs in no runner's terminal: none of ${terminalVariables.join(", ")} is set`,
  );
}

/** The input of the finished tool call; throws when the hook input carries none. */
function toolInputOf(input: string): unknown {
  let call: unknown;
  try {
    call = JSON.parse(input);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error("the hook input is not valid JSON");
  }
  if (typeof call !== "object" || call === null || !("tool_input" in call))
    throw new Error("the hook input has no tool_input");
  return call.tool_input;
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  const input = toolInputOf(await readStdin());
  const activity = createSocketAgentActivity({
    folder: activityFolder({
      platform: process.platform,
      home: homedir(),
      env: process.env,
    }),
  });
  await activity.report({ terminal: terminalOf(process.env), input });
}

/**
 * Ends the process rather than letting it run out: on Windows a pipe to a follower that reads
 * nothing would keep it, and the agent's turn, open without end.
 */
const endHook = () => process.exit(0);

main().then(endHook, (error: unknown) => {
  process.stderr.write(
    `activity hook: the tool call is not reported, the agent's turn goes on: ${error instanceof Error ? error.message : String(error)}\n`,
    endHook,
  );
});
