// Types of opening.js for the tests; the app loads the JavaScript only.

export const modName: string;

type Space = { id: string; tabs: { id: string }[] };
type Pane = { mod?: string; tab: string };

export function openTabOf(
  spaceId: string | null,
  spaces: Space[],
  panes: Pane[],
): string | null;

export function openOxolotl(
  spaceId: string | null,
  host: {
    spaces: Space[];
    panes: Pane[];
    run: (name: string, args: Record<string, unknown>) => void;
  },
): void;
