import {
  type ModelCatalog,
  ModelCatalogError,
  type ModelSource,
} from "../agent-catalog.contract/index.ts";
export function modelCatalog(
  discovery: ModelSource,
  config?: ModelSource,
): ModelCatalog {
  return {
    async modelsFor(agent) {
      const known = (await discovery.modelsFor(agent)) ?? fallback(agent);
      const configured = await config?.modelsFor(agent);
      if (known === undefined && configured === undefined)
        throw new ModelCatalogError(
          `No models for agent ${agent}. Add its models to models.json.`,
        );
      const offers = new Map(known?.map((model) => [model.id, model]));
      for (const model of configured ?? []) offers.set(model.id, model);
      return [...offers.values()];
    },
  };
}

function fallback(agent: string) {
  const entry = Object.hasOwn(defaults, agent) ? defaults[agent] : undefined;
  return entry?.models.map((id) => ({ id, efforts: entry.efforts }));
}

const defaults: Record<string, { models: string[]; efforts: string[] | null }> =
  {
    claude: {
      models: [
        "opus",
        "sonnet",
        "haiku",
        "claude-opus-5-5",
        "claude-sonnet-5-5",
        "claude-haiku-5-5",
        "claude-fable-5-2",
      ],
      efforts: ["low", "medium", "high", "xhigh", "max"],
    },
    codex: {
      models: [
        "gpt-6.2-sol",
        "gpt-6.2-astra",
        "gpt-6.1-terra",
        "gpt-6.1-sol",
        "gpt-6-astra",
        "gpt-6-sol",
        "gpt-6-luna",
        "gpt-5.6-sol",
        "gpt-5.6-terra",
        "gpt-5.6-luna",
      ],
      efforts: ["low", "medium", "high", "xhigh", "max", "ultra"],
    },
    agy: {
      models: ["gemini-3-pro-high", "gemini-3-pro-low", "gemini-3-flash"],
      efforts: null,
    },
  };
