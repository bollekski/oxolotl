// A host session has no command exit code. The agent reports its result through the CLI.
import { basename } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { shellWord } from "../../cross-cutting/shell-word.model/index.ts";
import { hookSkill } from "../../data/project-settings.contract/index.ts";
import {
  agentHookReported,
  readAgentAction,
  saveAgentResult,
} from "../../data/run-checkouts.git/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import { ownInvocation } from "../cli-invocation/index.ts";
import { agentCatalog, orcaRunner, runnerFor } from "../runner/index.ts";

const [, , record, orcaCommand] = process.argv;
if (!record)
  throw new Error("Missing agent hook action. Start hooks through a run.");
const path = record;

// The detached worker needs this for its runtime. The host it calls must start normally.
delete process.env.ELECTRON_RUN_AS_NODE;

const folder = process.cwd();
const { event, action } = await readAgentAction(path);

function brief() {
  const skill = hookSkill(action.prompt);
  const prompt =
    skill === undefined
      ? action.prompt
      : agentCatalog.skillInvocation(action.agent, skill) +
        action.prompt.slice(skill.length + 1);
  const report = `${ownInvocation()} run hook-result ${shellWord(event.run)} ${shellWord(basename(path))}`;
  return [
    prompt,
    `Run event:\n${JSON.stringify(event, null, 2)}`,
    `When the task is done, run \`${report}\`. If it failed, append \`--result "<reason>"\` to report the failure.`,
  ].join("\n\n");
}

async function start() {
  try {
    const runner =
      orcaCommand === undefined
        ? runnerFor(folder)
        : orcaRunner(folder, orcaCommand);
    const { handle } = await runner.launchAgent({
      agent: action.agent,
      model: action.model ?? null,
      effort: action.effort ?? null,
      workspace: folder,
      prompt: brief(),
    });
    return () => runner.coordinatorClosed(handle);
  } catch (error) {
    await saveAgentResult(path, {
      status: "failed",
      exitCode: null,
      output: error instanceof Error ? error.message : String(error),
    });
  }
}

/** Failed looks at the session in a row, about a minute, after which its result counts as unknown. */
const failedLooksLimit = 30;

/** The first result stands, so a passing failure of the host must not end the wait for the report. */
function toleratingFailures(closed: () => Promise<boolean>) {
  let failedLooks = 0;
  return async () => {
    try {
      const answer = await closed();
      failedLooks = 0;
      return answer;
    } catch (error) {
      failedLooks += 1;
      if (!(error instanceof RunnerError) || failedLooks >= failedLooksLimit)
        throw error;
      return false;
    }
  };
}

async function waitForReport(closed: () => Promise<boolean>) {
  while (!(await agentHookReported(path))) {
    await pause(2_000);
    if (await agentHookReported(path)) break;
    if (await closed()) {
      await saveAgentResult(path, {
        status: "aborted",
        reason:
          "The agent session closed without reporting a result. Check the session's output.",
      });
      break;
    }
  }
}

const session = await start();
if (session !== undefined) {
  try {
    await waitForReport(toleratingFailures(session));
  } catch (error) {
    await saveAgentResult(path, {
      status: "aborted",
      reason: `Cannot observe the agent hook session. Check the session's output. ${error instanceof Error ? error.message : String(error)}`,
    });
  }
}
