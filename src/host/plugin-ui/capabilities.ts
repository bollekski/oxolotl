// The optional capabilities of the host that shows the editor (`host.capabilities`), asked once per
// editor. A control that needs a missing capability does not show.
import {
  type HostCapabilities,
  requests,
} from "../ui-facade.contract/index.ts";
import { frame, messageOf } from "./frame.ts";

/**
 * What a host answers that predates `host.capabilities`: only Orca's worker did, and it has both.
 * Orca reloads the editor on its own while its worker keeps its code until a restart.
 */
const PREDATING_HOST: HostCapabilities = { navigation: true, status: true };

let asked: Promise<HostCapabilities> | null = null;
let known: HostCapabilities | null = null;

/** Asks the host once; later calls get the same answer. */
export function hostCapabilities(): Promise<HostCapabilities> {
  asked ??= ask().then((capabilities) => {
    known = capabilities;
    return capabilities;
  });
  return asked;
}

/** Whether the host brings a terminal to the front; false until its answer came. */
export function canNavigate(): boolean {
  return known?.navigation ?? false;
}

async function ask(): Promise<HostCapabilities> {
  let answer: unknown;
  try {
    answer = await frame.plugin.request(requests.hostCapabilities, {});
  } catch (error) {
    console.warn(
      `${requests.hostCapabilities} failed (${messageOf(error)}); the editor shows every control, as before the host reported its capabilities.`,
    );
    return PREDATING_HOST;
  }
  return readCapabilities(answer);
}

function readCapabilities(answer: unknown): HostCapabilities {
  if (
    typeof answer === "object" &&
    answer !== null &&
    "navigation" in answer &&
    "status" in answer &&
    typeof answer.navigation === "boolean" &&
    typeof answer.status === "boolean"
  )
    return { navigation: answer.navigation, status: answer.status };
  throw new Error(
    `${requests.hostCapabilities} answered ${JSON.stringify(answer)}, not {"navigation": boolean, "status": boolean}; the host's facade and this editor disagree, restart the host.`,
  );
}
