// Orca's status bar item shows the status the UI facade picks (src/host/ui-facade/status.ts): the
// run that works now and its step, the task a worker holds, or its coordinator while no worker
// holds one; the product name while none runs. A click opens the editor (open-command.ts); when
// that fails, the item shows why until the next click.
import { name } from "../../cross-cutting/product.model/index.ts";
import type { RunningRun, StatusDisplay } from "../ui-facade.contract/index.ts";
import type { OrcaHost, StatusBarItem } from "./orca.ts";

/** The id of the item in the plugin's manifest. */
const STATUS_BAR_ID = "run";

/** The longest `text` `statusBar.update` takes (docs/orca-facts.md, "Status bar"). */
export const BAR_TEXT_MAX = 64;

/** The longest `tooltip` `statusBar.update` takes (docs/orca-facts.md, "Status bar"). */
const BAR_TOOLTIP_MAX = 256;

const SEPARATOR = " | ";
const CUT = "…";

/** What the item shows for the running run, null while none runs. */
export function barItem(run: RunningRun | null): StatusBarItem {
  if (run === null)
    return {
      id: STATUS_BAR_ID,
      visible: true,
      text: name,
      icon: "activity",
      tone: "neutral",
      tooltip: `Open the ${name} editor of the focused workspace`,
    };
  const ids = run.items.join(", ");
  const { who, what } = stepOf(run);
  return {
    id: STATUS_BAR_ID,
    visible: true,
    text: fitted(who, what),
    icon: "activity",
    tone: "accent",
    tooltip: `${who}${SEPARATOR}${what}\n${name}: ${ids}`,
  };
}

/** What the item shows after a click failed to open the editor: `message` names cause and next step. */
export function failedItem(message: string): StatusBarItem {
  return {
    id: STATUS_BAR_ID,
    visible: true,
    text: `${name}: editor not opened`,
    icon: "warning",
    tone: "danger",
    tooltip:
      message.length <= BAR_TOOLTIP_MAX
        ? message
        : message.slice(0, BAR_TOOLTIP_MAX - CUT.length) + CUT,
  };
}

/**
 * Who works the run now: the item and step of the worked task, whose title is `<item> <step>`,
 * else the run's ids and its coordinator.
 */
function stepOf({ items, worked }: RunningRun): { who: string; what: string } {
  if (worked === null) return { who: items.join(", "), what: "coordinator" };
  const item = items.find((id) => worked.startsWith(`${id} `));
  if (item === undefined)
    throw new Error(
      `the task "${worked}" names none of the run's items ${items.join(", ")}; its title does not start with an item's id, as the pipeline's plan writes it`,
    );
  return { who: item, what: worked.slice(item.length + 1) };
}

/**
 * Who and what within `BAR_TEXT_MAX`. Who loses its front first: the end of an id names the
 * item, its front the feature.
 */
function fitted(who: string, what: string): string {
  const tail = SEPARATOR + what;
  const room = BAR_TEXT_MAX - tail.length;
  return (
    (who.length <= room ? who : CUT + who.slice(who.length - room + 1)) + tail
  );
}

/** The status bar of Orca, as the facade's status display. */
export function createOrcaStatusBar(host: OrcaHost): StatusDisplay {
  return {
    async show(view) {
      await host.call(
        "statusBar.update",
        view.kind === "failure" ? failedItem(view.message) : barItem(view.run),
      );
    },
  };
}
