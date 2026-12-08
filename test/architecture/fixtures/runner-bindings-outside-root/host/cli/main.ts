import { createCatalog } from "../../logic/agent-catalog.builtin/index.ts";
import { createRunner as herdrRunner } from "../../logic/runner.herdr/index.ts";
import { createRunner as orcaRunner } from "../../logic/runner.orca/index.ts";

export const runners = [orcaRunner(), herdrRunner(), createCatalog()];
