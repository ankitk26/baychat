import { createServerFn } from "@tanstack/react-start";
import * as Schema from "effect/Schema";
import { getProviderApiKey } from "~/lib/provider-api-keys.server";
import { getAuthUser } from "./get-auth";

export type OpenRouterCredits = {
	/** Credits still available, `total - used`. */
	remaining: number;
	/** Credits spent so far. */
	used: number;
	/** Credits ever purchased on the account. */
	total: number;
};

// OpenRouter returns the credit balance of the key's account.
const OPENROUTER_CREDITS_URL = "https://openrouter.ai/api/v1/credits";

const openRouterCreditsResponseSchema = Schema.Struct({
	data: Schema.Struct({
		total_credits: Schema.Number,
		total_usage: Schema.Number,
	}),
});

const decodeCreditsResponse = Schema.decodeUnknownOption(
	openRouterCreditsResponseSchema,
	{ onExcessProperty: "ignore" },
);

export const getOpenRouterCredits = createServerFn({ method: "POST" }).handler(
	async (): Promise<OpenRouterCredits | null> => {
		const authUser = await getAuthUser();
		if (!authUser?._id) {
			return null;
		}

		// The key never leaves the server; only the balance is returned.
		const apiKey = await getProviderApiKey(authUser._id, "openrouter");
		if (!apiKey?.trim()) {
			return null;
		}

		try {
			const response = await fetch(OPENROUTER_CREDITS_URL, {
				headers: { Authorization: `Bearer ${apiKey}` },
			});
			if (!response.ok) {
				return null;
			}

			const body = await response.json();
			const decoded = decodeCreditsResponse(body);
			if (decoded._tag === "None") {
				return null;
			}
			const { total_credits: total, total_usage: used } = decoded.value.data;
			return { total, used, remaining: total - used };
		} catch {
			return null;
		}
	},
);
