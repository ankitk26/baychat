import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createXai } from "@ai-sdk/xai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { createServerFn } from "@tanstack/react-start";
import { generateText } from "ai";
import * as Cause from "effect/Cause";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { getProviderApiKey } from "~/lib/provider-api-keys.server";
import { getAuthUser } from "~/server-fns/get-auth";
import type { Provider } from "~/types";

const TITLE_SYSTEM_PROMPT =
	"You generate short chat titles. " +
	"Return ONLY the title text (no labels like 'Title:' and no quotes). " +
	"Use 2-10 words. " +
	"No conversational filler.";

const buildTitlePrompt = (userMessage: string) =>
	"Write a concise title for this user message:\n\n" +
	"'''\n" +
	userMessage +
	"\n'''\n\n" +
	"Return only the title.";

// Cheap, widely available title model for OpenRouter routing.
const TITLE_OPENROUTER_MODEL = "google/gemini-2.5-flash-lite";

const titleModelForKey = (provider: Provider, apiKey: string) => {
	switch (provider) {
		case "openrouter":
			return createOpenRouter({ apiKey }).chat(TITLE_OPENROUTER_MODEL);
		case "gemini":
			return createGoogleGenerativeAI({ apiKey })("gemini-2.5-flash");
		case "anthropic":
			return createAnthropic({ apiKey })("claude-3-5-haiku-latest");
		case "xai":
			return createXai({ apiKey })("grok-4");
		case "openai":
			return createOpenAI({ apiKey })("gpt-5.4-nano");
	}
};

class ChatTitleError extends Error {}

const resolveTitleModel = (authId: string, useOpenRouter: boolean) =>
	Effect.gen(function* () {
		if (useOpenRouter) {
			const openRouterKey = yield* Effect.tryPromise(() =>
				getProviderApiKey(authId, "openrouter"),
			).pipe(Effect.catch(() => Effect.succeed(null)));
			if (openRouterKey?.trim()) {
				return titleModelForKey("openrouter", openRouterKey);
			}
		}

		for (const provider of ["gemini", "anthropic", "xai", "openai"] as const) {
			const apiKey = yield* Effect.tryPromise(() =>
				getProviderApiKey(authId, provider),
			).pipe(Effect.catch(() => Effect.succeed(null)));
			if (apiKey?.trim()) return titleModelForKey(provider, apiKey);
		}

		if (!useOpenRouter) {
			const openRouterKey = yield* Effect.tryPromise(() =>
				getProviderApiKey(authId, "openrouter"),
			).pipe(Effect.catch(() => Effect.succeed(null)));
			if (openRouterKey?.trim()) {
				return titleModelForKey("openrouter", openRouterKey);
			}
		}

		const titleGenerationKey = yield* Config.String(
			"OPENROUTER_CHAT_TITLE_GENERATION_KEY",
		).pipe(Effect.option);

		if (titleGenerationKey._tag === "None" || !titleGenerationKey.value) {
			return yield* Effect.fail(new ChatTitleError("not-configured"));
		}
		return titleModelForKey("openrouter", titleGenerationKey.value);
	}).pipe(
		Effect.catch((error) =>
			Effect.fail(
				error instanceof ChatTitleError
					? error
					: new ChatTitleError("resolve-failed"),
			),
		),
	);

const getChatTitleArgs = Schema.Struct({
	userMessage: Schema.NonEmptyString,
	useOpenRouter: Schema.Boolean,
});

export const getChatTitle = createServerFn({ method: "POST" })
	.validator(Schema.toStandardSchemaV1(getChatTitleArgs))
	.handler(({ data }) =>
		Effect.runPromise(
			Effect.gen(function* () {
				const authUser = yield* Effect.promise(() => getAuthUser());
				if (!authUser || !authUser._id) {
					return yield* Effect.fail(new ChatTitleError("unauthenticated"));
				}

				const model = yield* resolveTitleModel(
					authUser._id,
					data.useOpenRouter,
				);

				const { text: generatedTitle } = yield* Effect.tryPromise(() =>
					generateText({
						model,
						system: TITLE_SYSTEM_PROMPT,
						prompt: buildTitlePrompt(data.userMessage),
					}),
				).pipe(
					Effect.catchCause((cause) =>
						Effect.logError(
							"[chat-title] generateText failed:\n" + Cause.pretty(cause),
						).pipe(
							Effect.andThen(
								Effect.fail(new ChatTitleError("generation-failed")),
							),
						),
					),
				);

				return generatedTitle;
			}).pipe(
				// Keep the thrown-message contract the client relies on, but log
				// the full failure cause for diagnosis first.
				Effect.catchCause((cause) =>
					Effect.logError(
						"[chat-title] request failed:\n" + Cause.pretty(cause),
					).pipe(
						Effect.andThen(Effect.die("Could not generate a chat title.")),
					),
				),
			),
		),
	);
