import { allModelProviders } from "~/constants/model-providers";
import type { Model } from "~/types";

export type OpenRouterModelId =
	(typeof allModelProviders)[number]["models"][number]["openRouterModelId"];

// SAFETY: every key below comes straight from the allModelProviders
// catalog, so the record ends up complete for the OpenRouterModelId union.
export const openRouterModelLookup: Record<OpenRouterModelId, Model> =
	Object.create(null);

for (const provider of allModelProviders) {
	for (const model of provider.models) {
		openRouterModelLookup[model.openRouterModelId] = model;
	}
}

export function getModelByOpenRouterId(id: string): Model | undefined {
	// SAFETY: unknown ids simply miss the lookup and return undefined.
	return openRouterModelLookup[id as OpenRouterModelId];
}
