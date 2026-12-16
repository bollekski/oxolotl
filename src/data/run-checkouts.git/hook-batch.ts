// Keeps one event's waiting actions in order across calls from the coordinator.
import { readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { runHooks } from "../project-settings.contract/index.ts";
import { runWaitingActions } from "./hooks.ts";

const batch = process.argv[2];
if (!batch)
  throw new Error("Missing hook batch record. Start hooks through a run.");
const { event, key, waiting, agentWorker } = JSON.parse(
  await readFile(batch, "utf8"),
);
await runWaitingActions(
  dirname(batch),
  event,
  key,
  runHooks(waiting, batch),
  agentWorker,
);
await writeFile(`${batch}.done`, "");
