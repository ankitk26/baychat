/**
 * Fetches model input modalities from models.dev API.
 * Scans all providers (not just openrouter) and merges modalities per model ID
 * so all models are covered even if they only appear under non-openrouter providers.
 * Results are cached for the lifetime of the app via Effect.cached, which also
 * deduplicates concurrent callers.
 */

import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

export type InputModality = "text" | "image" | "pdf";

const SUPPORTED_MODALITIES = new Set<string>(["text", "image", "pdf"]);

// models.dev reports modalities beyond the ones this app consumes (e.g.
// "video", "audio"), so decode loosely and filter afterwards.
const modelsDevModelSchema = Schema.Struct({
	id: Schema.String,
	modalities: Schema.optional(
		Schema.Struct({
			input: Schema.optional(Schema.Array(Schema.String)),
			output: Schema.optional(Schema.Array(Schema.String)),
		}),
	),
});

const modelsDevProviderSchema = Schema.Struct({
	models: Schema.optional(Schema.Record(Schema.String, modelsDevModelSchema)),
});

const modelsDevApiSchema = Schema.Record(
	Schema.String,
	modelsDevProviderSchema,
);

const decodeModelsDevApi = Schema.decodeUnknownOption(modelsDevApiSchema, {
	onExcessProperty: "ignore",
});

const fetchModalities = Effect.gen(function* () {
	const response = yield* Effect.tryPromise({
		try: () => fetch("https://models.dev/api.json"),
		catch: (error) => new Error(`models.dev request failed: ${String(error)}`),
	});

	if (!response.ok) {
		return yield* Effect.fail(
			new Error(
				`models.dev API returned ${response.status}: ${response.statusText}`,
			),
		);
	}

	// SAFETY: response.json() is typed any by the DOM lib; the payload is
	// validated by the models.dev schema right after.
	const data = yield* Effect.tryPromise({
		try: () => response.json() as Promise<unknown>,
		catch: (error) =>
			new Error(`models.dev response parse failed: ${String(error)}`),
	});

	const providers = yield* Effect.fromOption(
		decodeModelsDevApi(data),
		() => new Error("models.dev payload invalid"),
	);

	const map = new Map<string, InputModality[]>();

	// Scan ALL providers and merge modalities per model ID
	for (const provider of Object.values(providers)) {
		if (!provider.models) continue;
		for (const model of Object.values(provider.models)) {
			const raw = (model.modalities?.input ?? []).filter(
				(modality): modality is InputModality =>
					SUPPORTED_MODALITIES.has(modality),
			);
			if (raw.length === 0) continue;

			const existing = map.get(model.id) ?? [];
			const merged = [...new Set([...existing, ...raw])];
			map.set(model.id, merged);
		}
	}

	return map;
}).pipe(
	// Failed fetches resolve to an empty map so they are never cached —
	// the next caller retries the network instead.
	Effect.catch((error) => {
		console.error("Failed to fetch model modalities from models.dev:", error);
		return Effect.succeed(new Map<string, InputModality[]>());
	}),
);

// Effect.cached shares one in-flight run between concurrent callers and
// memoizes the successful result for the process lifetime.
const cachedModalities = Effect.cached(fetchModalities).pipe(Effect.flatten);

/**
 * Fetches model modalities from models.dev and returns a Map of
 * openRouterModelId → input modalities. Results are cached in memory after
 * the first successful fetch.
 */
export const getModelModalities = (): Promise<Map<string, InputModality[]>> =>
	Effect.runPromise(cachedModalities);

/**
 * Returns the input modalities for a given OpenRouter model ID.
 * Returns an empty array if the model is not found or data hasn't been fetched yet.
 */
export function getInputModalitiesForModel(
	modalities: Map<string, InputModality[]>,
	openRouterModelId: string,
): InputModality[] {
	return modalities.get(openRouterModelId) ?? [];
}
