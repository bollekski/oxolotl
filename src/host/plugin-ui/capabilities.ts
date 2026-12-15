// The optional capabilities of the host that shows the editor (`host.capabilities`), asked once per
// editor. A control that needs a missing capability does not show.
import {
  type HostCapabilities,
  requests,
} from "../ui-facade.contract/index.ts";
import { messageOf, transport } from "./frame.ts";

let asked: Promise<HostCapabilities> | null = null;

/** Reveals the control when the host confirms that it can navigate. */
export function showWithNavigation(control: HTMLElement): void {
  control.hidden = true;
  asked ??= ask();
  void asked.then(
    ({ navigation }) => {
      control.hidden = !navigation;
    },
    (error: unknown) =>
      console.error(`${requests.hostCapabilities}: ${messageOf(error)}`),
  );
}

async function ask(): Promise<HostCapabilities> {
  return readCapabilities(
    await transport.request(requests.hostCapabilities, {}),
  );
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
