import { cliName } from "../../../cross-cutting/product.model/index.ts";
import type { HostIdentity } from "../texts/index.ts";

export const orca: HostIdentity = {
  kind: "plugin",
  name: "Orca",
  command: "orca",
};
export const herdr: HostIdentity = { kind: "server", name: "herdr" };
export const browser: HostIdentity = {
  kind: "server",
  name: `${cliName} ui`,
};
