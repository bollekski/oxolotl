// How the palette entry "oxolotl" opens the pane: as a tab of the shown space whose only pane is
// this mod, one per space. The palette runs one fixed command, so the entry opens this mod as an
// overlay (`mod.open`), whose copy finds the space's open tab or makes one, then closes itself
// (docs/herdr-facts.md, "oxolotl's tab").

/** The name the app knows this mod by: its folder under `mods/`, as `oxo init` installs it. */
export const modName = "oxolotl";

/** The id of the tab of `spaceId` that holds a pane of this mod, or null when it has none. */
export function openTabOf(spaceId, spaces, panes) {
  const space = spaces.find(({ id }) => id === spaceId);
  if (space === undefined) return null;
  const tabs = new Set(space.tabs.map(({ id }) => id));
  const pane = panes.find(({ mod, tab }) => mod === modName && tabs.has(tab));
  return pane === undefined ? null : pane.tab;
}

/**
 * Shows the oxolotl tab of `spaceId`, or opens one there whose copy knows its space through its
 * props: a new tab's copy still sees the previous tab in `focused()`.
 */
export function openOxolotl(spaceId, { spaces, panes, run }) {
  const tab = openTabOf(spaceId, spaces, panes);
  if (tab !== null) run("tab.select", { id: tab });
  else
    run("tab.new", {
      // Without a space the app opens the tab in the shown one, or starts a space.
      ...(spaceId === null ? {} : { space: spaceId }),
      name: modName,
      mod: modName,
      props: { space: spaceId },
    });
}
