import * as Effect from "effect/Effect";
import * as Schedule from "effect/Schedule";
import type { Provider } from "~/types";

// Transient network blips against the Convex site URL get a short bounded
// backoff instead of an immediate hard failure.
const retryNetwork = Effect.retry({
	times: 3,
	schedule: Schedule.exponential("50 millis", 2),
});

export const getProviderApiKey = (
	authId: string,
	provider: Provider,
): Promise<string | null> =>
	Effect.gen(function* () {
		const siteUrl = process.env.VITE_CONVEX_SITE_URL;
		const serverSecret = process.env.BAYCHAT_INTERNAL_API_SECRET;
		if (!siteUrl || !serverSecret) {
			return yield* Effect.fail(
				new Error("Provider API key service is not configured."),
			);
		}

		const response = yield* retryNetwork(
			Effect.tryPromise(() =>
				fetch(`${siteUrl.replace(/\/$/, "")}/internal/provider-api-key`, {
					method: "POST",
					headers: {
						Authorization: `Bearer ${serverSecret}`,
						"Content-Type": "application/json",
					},
					body: JSON.stringify({ authId, provider }),
				}),
			).pipe(
				// The HTTP layer surfaces transport failures as thrown errors;
				// non-ok statuses are permanent, so retry only until the response.
				Effect.catch(() =>
					Effect.fail(new Error("Provider API key request failed.")),
				),
			),
		);

		if (!response.ok) {
			return yield* Effect.fail(
				new Error("Unable to retrieve the provider API key."),
			);
		}

		const result: { apiKey: string | null } = yield* Effect.tryPromise(() =>
			response.json(),
		).pipe(Effect.catch(() => Effect.fail(new Error("Invalid key response."))));
		return result.apiKey;
	}).pipe(Effect.runPromise);
