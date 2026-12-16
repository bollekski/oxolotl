// Agent activity over local sockets: each follower listens on a socket of its own in one folder of
// the user's, and a report goes to every socket there. A tool call may hold secrets, so it passes
// from process to process and never reaches the disk; without a follower it goes nowhere.
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { mkdir, readdir, rename, rm, writeFile } from "node:fs/promises";
import { connect, createServer, type Server, type Socket } from "node:net";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { name as product } from "../../cross-cutting/product.model/index.ts";
import {
  type ActivityFollower,
  type AgentActivity,
  AgentActivityError,
  type ToolCall,
} from "../agent-activity.contract/index.ts";

/** How long a follower may take nothing of a report: the agent's turn waits for the report. */
const STALLED_MS = 1_000;
const EXTENSION = ".sock";
/** The recordings of versions that kept the tool calls in files. */
const RECORDING_EXTENSION = ".jsonl";
/** Windows has no sockets in folders: there the file in the folder only names a pipe. */
const namesPipes = process.platform === "win32";

export function createSocketAgentActivity({
  folder,
}: {
  folder: string;
}): AgentActivity {
  return {
    report: (call) =>
      failingAs(`Cannot report a tool call in ${folder}`, () =>
        report(folder, call),
      ),
    follow: (follower) =>
      failingAs(`Cannot follow the agent activity in ${folder}`, () =>
        follow(folder, follower),
      ),
  };
}

async function report(folder: string, call: ToolCall): Promise<void> {
  const followers = await followersIn(folder);
  const message = JSON.stringify(call);
  await Promise.all(followers.map((name) => deliver(folder, name, message)));
}

async function followersIn(folder: string): Promise<string[]> {
  try {
    const names = await readdir(folder);
    return names.filter((name) => name.endsWith(EXTENSION));
  } catch (error) {
    if (hasCode(error, "ENOENT")) return [];
    throw error;
  }
}

/** Sends `message` to the follower `name`; one that ended without a goodbye is removed. */
async function deliver(
  folder: string,
  name: string,
  message: string,
): Promise<void> {
  try {
    await send(addressOf(folder, name), message);
  } catch (error) {
    if (!hasCode(error, "ECONNREFUSED") && !hasCode(error, "ENOENT"))
      throw error;
    await rm(join(folder, name), { force: true });
  }
}

/** Resolves once the system holds the whole message, whether or not the follower has read it. */
function send(address: string, message: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = connect(address);
    socket.setTimeout(STALLED_MS, () =>
      socket.destroy(
        new AgentActivityError(
          `A follower of the agent activity took nothing for ${STALLED_MS} ms. Restart the host that shows the map.`,
        ),
      ),
    );
    socket.once("error", reject);
    socket.end(message, () => {
      socket.destroy();
      resolve();
    });
  });
}

async function follow(
  folder: string,
  follower: ActivityFollower,
): Promise<() => void> {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await removeRecordings(folder);
  const server = createServer(hearing(follower));
  const id = randomBytes(4).toString("hex");
  const name = `${id}${EXTENSION}`;
  await listen(server, namesPipes ? addressOf(folder, name) : join(folder, id));
  server.on("error", (error) => follower.failed(unreadable(error)));
  // The follow holds no process open: its host decides how long it runs.
  server.unref();
  // Reports see the name only now that the server answers; before, they would remove it as ended.
  if (namesPipes) await writeFile(join(folder, name), "");
  else await rename(join(folder, id), join(folder, name));
  return () => {
    server.close();
    rmSync(join(folder, name), { force: true });
  };
}

function addressOf(folder: string, name: string): string {
  return namesPipes ? `\\\\.\\pipe\\${product}-${name}` : join(folder, name);
}

async function removeRecordings(folder: string): Promise<void> {
  for (const name of await readdir(folder)) {
    if (name.endsWith(RECORDING_EXTENSION))
      await rm(join(folder, name), { force: true });
  }
}

function listen(server: Server, address: string): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(address, () => {
      server.off("error", reject);
      resolve();
    });
  });
}

/** Takes one call per connection and hands the calls on in the order of their connections. */
function hearing(follower: ActivityFollower): (connection: Socket) => void {
  let handedOn: Promise<void> = Promise.resolve();
  return (connection) => {
    const call = text(connection).then(parseCall);
    handedOn = Promise.all([call, handedOn])
      .then(([heard]) => follower.heard(heard))
      .catch((error: unknown) => follower.failed(unreadable(error)));
  };
}

function parseCall(message: string): ToolCall {
  let call: unknown;
  try {
    call = JSON.parse(message);
  } catch (error) {
    throw new AgentActivityError(
      "A report of the agent activity is no JSON. Check the hook that sends it.",
      { cause: error },
    );
  }
  if (
    typeof call !== "object" ||
    call === null ||
    !("terminal" in call) ||
    typeof call.terminal !== "string" ||
    !("input" in call)
  )
    throw new AgentActivityError(
      "A report of the agent activity lacks terminal or input. Check the hook that sends it.",
    );
  return { terminal: call.terminal, input: call.input };
}

function unreadable(error: unknown): AgentActivityError {
  return error instanceof AgentActivityError
    ? error
    : new AgentActivityError(
        `Cannot read a report of the agent activity: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Error && "code" in error && error.code === code;
}

/** The result of `action`; a system failure becomes the contract's error, named by `what`. */
async function failingAs<Result>(
  what: string,
  action: () => Promise<Result>,
): Promise<Result> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof AgentActivityError) throw error;
    if (error instanceof Error && "code" in error)
      throw new AgentActivityError(`${what}: ${error.message}`, {
        cause: error,
      });
    throw error;
  }
}
