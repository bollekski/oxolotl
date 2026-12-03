export type Placement = { path: string; file: string; id: string };
export const locationOf = (placement: Placement) => ({
  location: placement.file,
});
