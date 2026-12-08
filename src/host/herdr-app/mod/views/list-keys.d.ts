export type TreeStep =
  | { kind: "select"; index: number }
  | { kind: "expand"; id: string; open: boolean }
  | { kind: "open"; id: string }
  | { kind: "stay" };

export function treeStep(
  key: string,
  list: {
    tab: string;
    rows: { id: string; parent?: string | null; expanded?: boolean | null }[];
  },
  active: string | null,
  filtered: boolean,
): TreeStep | null;
