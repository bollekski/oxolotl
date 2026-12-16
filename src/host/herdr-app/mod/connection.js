// How the pane reaches `oxo ui` of its project. `oxo ui` in a terminal of herdr-core names its
// project, address and token in its terminal's labels. Each space has a server of its own, so what
// the server starts shows in that space: the pane finds it by the project's and the space's label
// or starts one, waits for the address and asks the server once (docs/herdr-facts.md,
// "oxolotl's pane").

import { messageOf } from "./message.js";

/** The labels `oxo ui` sets on its terminal; the first one's value is the project's folder. */
export const serverLabels = {
  project: "oxo.ui",
  address: "oxo.ui.address",
  token: "oxo.ui.token",
};

/**
 * The label that names the space a server serves, which runner.herdr reads. The app's own
 * `herdr.space` would give the server a tab in the space.
 */
export const spaceLabel = "oxo.space";

/**
 * The label that names the installation a server was started from. The app reloads the pane after
 * `oxo init` while the server runs on with the code it started with, so the pane replaces a server
 * of another installation.
 */
export const installationLabel = "oxo.installation";

/** How often and how long the pane waits for a started server's address: about 20 s. */
const ADDRESS_ATTEMPTS = 80;
const ADDRESS_PAUSE_MS = 250;

/** The newest lines of an ended server that the pane shows. */
const LAST_LINES = 12;

/** Why the pane cannot show the project: `kind` picks its text, `detail` is shown below it. */
export class PaneFault extends Error {
  constructor(kind, detail) {
    super(detail === null ? kind : `${kind}: ${detail}`);
    this.name = "PaneFault";
    this.kind = kind;
    this.detail = detail;
  }
}

/** The project of a space: the root of the Git repository its folder lies in. */
export async function projectOf(space, exec) {
  if (space === null) throw new PaneFault("noProject", null);
  if (space.machine !== null) throw new PaneFault("remote", space.machine);
  if (space.folder === "") throw new PaneFault("noProject", "~");
  let answer;
  try {
    answer = await exec("git", ["rev-parse", "--show-toplevel"], {
      cwd: space.folder,
    });
  } catch (error) {
    throw new PaneFault("noProject", `${space.folder}: ${messageOf(error)}`);
  }
  if (answer.code !== 0)
    throw new PaneFault(
      "noProject",
      `${space.folder}: ${answer.stderr.trim()}`,
    );
  return answer.stdout.trim();
}

/**
 * The server of `project` in `space`, found or started: its terminal, address and token, after it
 * answered. `starting` hears that none of this installation ran and the pane starts one; `serving`
 * hears the server's terminal as soon as it is known, so a pane that goes before the answer can
 * still end it.
 */
export async function connect({
  project,
  space,
  launch,
  hc,
  fetch,
  pause,
  starting,
  serving,
}) {
  if (launch === null) throw new PaneFault("notInstalled", null);
  const anyInstallation = [
    "--label",
    `${serverLabels.project}=${project}`,
    "--label",
    `${spaceLabel}=${space}`,
  ];
  const labels = [
    ...anyInstallation,
    "--label",
    `${installationLabel}=${launch.installation}`,
  ];
  let [terminal] = await servingTerminals(hc, labels);
  if (terminal === undefined) {
    starting();
    for (const outdated of await servingTerminals(hc, anyInstallation))
      await hcJson(hc, ["kill", outdated, "--json"]);
    terminal = await startServer(hc, project, labels, launch);
  }
  serving(terminal);
  const server = await announced(hc, terminal, pause);
  await askServer(fetch, server);
  return server;
}

/**
 * Ends the server in `terminal` when its pane goes, since closing a space leaves it running; null
 * while the pane knows none. `terminal.kill` of `run` still goes out while the app quits.
 */
export function stopServer(terminal, run) {
  if (terminal !== null) run("terminal.kill", { terminal });
}

async function servingTerminals(hc, labels) {
  const answer = await hcJson(hc, ["ls", ...labels, "--json"]);
  if (!Array.isArray(answer.terminals))
    throw new Error("hc ls answered without terminals. Its answer changed.");
  return answer.terminals.map(({ address }) => address);
}

async function startServer(hc, project, labels, launch) {
  const environment = Object.entries(launch.env).map(
    ([name, value]) => `${name}=${value}`,
  );
  let answer;
  try {
    answer = await hcJson(hc, [
      "run",
      "--bg",
      "--json",
      "--no-parent",
      "--cwd",
      project,
      ...labels,
      "--",
      "env",
      ...environment,
      ...launch.argv,
      "ui",
      "--json",
    ]);
  } catch (error) {
    throw new PaneFault("startFailed", messageOf(error));
  }
  if (typeof answer.address !== "string")
    throw new PaneFault("startFailed", "hc run answered without an address.");
  return answer.address;
}

/** Waits until the server's terminal carries its address and token, or ends. */
async function announced(hc, terminal, pause) {
  for (let attempt = 0; attempt < ADDRESS_ATTEMPTS; attempt++) {
    const answer = await hcJson(hc, ["get", terminal, "--json"]);
    const labels = answer.labels ?? {};
    const address = labels[serverLabels.address];
    const token = labels[serverLabels.token];
    if (answer.state === "live" && address && token)
      return { terminal, address, token };
    if (answer.state === "finished")
      throw new PaneFault("ended", await lastLines(hc, terminal));
    await pause(ADDRESS_PAUSE_MS);
  }
  throw new PaneFault("silent", `hc kill ${terminal}`);
}

async function lastLines(hc, terminal) {
  const answer = await hcJson(hc, ["read", terminal, "--json"]);
  return String(answer.text ?? "")
    .trimEnd()
    .split("\n")
    .slice(-LAST_LINES)
    .join("\n");
}

/** Asks the server for the host's capabilities, the cheapest request with the token. */
async function askServer(fetch, { terminal, address, token }) {
  let response;
  try {
    response = await fetch(`${address}/requests/host.capabilities`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    throw new PaneFault(
      "noAnswer",
      `hc kill ${terminal}  (${messageOf(error)})`,
    );
  }
  if (!response.ok)
    throw new PaneFault(
      "noAnswer",
      `hc kill ${terminal}  (HTTP ${response.status})`,
    );
}

/** hc's answer as JSON; throws with what hc said when it refused or answered no JSON. */
async function hcJson(hc, args) {
  const { code, stdout, stderr } = await hc(args);
  let answer;
  try {
    answer = JSON.parse(stdout);
  } catch {
    throw new Error(
      `hc ${args[0]} answered no JSON (exit ${code}): ${(stderr || stdout).trim()}`,
    );
  }
  if (code !== 0 || answer.error !== undefined)
    throw new Error(
      `hc ${args[0]} failed (exit ${code}): ${JSON.stringify(answer.error ?? answer)}`,
    );
  return answer;
}
