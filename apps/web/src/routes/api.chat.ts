import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { google } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createXai } from "@ai-sdk/xai";
import { generateRandomUUID } from "@backend/generate-random-uuid";
import { getBaychatTextContent } from "@backend/part-metadata";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { createFileRoute } from "@tanstack/react-router";
import {
	consumeStream,
	convertToModelMessages,
	createUIMessageStreamResponse,
	smoothStream,
	streamText,
	toUIMessageStream,
} from "ai";
import type { FileUIPart, UIMessagePart, UIDataTypes, UITools } from "ai";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { systemMessage } from "~/constants/system-message";
import { fetchAuthMutation } from "~/lib/auth-server";
import { chatErrorResponse, normalizeChatError } from "~/lib/chat-errors";
import { api, toConvexRef } from "~/lib/confect-api";
import { getProviderApiKey } from "~/lib/provider-api-keys.server";
import { getAuthUser } from "~/server-fns/get-auth";
import {
	defaultApiKeys,
	type ApiKeys,
	type CustomUIMessage,
	type Model,
	type Provider,
} from "~/types";

const getProviderForRequest = (
	model: Model,
	useOpenRouter: boolean,
): Provider | null => {
	if (useOpenRouter) return "openrouter";
	if (model.openRouterModelId.startsWith("google")) return "gemini";
	if (model.openRouterModelId.startsWith("openai")) return "openai";
	if (model.openRouterModelId.startsWith("anthropic")) return "anthropic";
	if (model.openRouterModelId.startsWith("x-ai")) return "xai";
	return null;
};

const resolveModelForRequest = (
	requestModel: Model,
	apiKeys: ApiKeys,
	useOpenRouter: boolean,
	isWebSearchEnabled: boolean,
	isTrial: boolean,
) => {
	if (isTrial) {
		const trialKey = process.env.OPENROUTER_TRIAL_API_KEY;
		if (!trialKey) {
			throw new Error("Trial messaging is not configured.");
		}
		const openRouter = createOpenRouter({ apiKey: trialKey });
		return openRouter.chat(
			isWebSearchEnabled
				? `${requestModel.openRouterModelId}:online`
				: requestModel.openRouterModelId,
		);
	}

	if (useOpenRouter && apiKeys.openrouter.trim() !== "") {
		const openRouter = createOpenRouter({ apiKey: apiKeys.openrouter });
		if (isWebSearchEnabled) {
			return openRouter.chat(`${requestModel.openRouterModelId}:online`);
		}
		return openRouter.chat(requestModel.openRouterModelId);
	}

	if (!useOpenRouter) {
		if (requestModel.openRouterModelId.startsWith("google")) {
			if (apiKeys.gemini.trim() === "") {
				throw new Error("API Key for Google is not provided.");
			}
			return createGoogleGenerativeAI({ apiKey: apiKeys.gemini })(
				requestModel.modelId,
			);
		}

		if (requestModel.openRouterModelId.startsWith("openai")) {
			if (apiKeys.openai.trim() === "") {
				throw new Error("API Key for OpenAI not provided.");
			}
			return createOpenAI({ apiKey: apiKeys.openai })(requestModel.modelId);
		}

		if (requestModel.openRouterModelId.startsWith("anthropic")) {
			if (apiKeys.anthropic.trim() === "") {
				throw new Error("API Key for Anthropic not provided.");
			}
			return createAnthropic({ apiKey: apiKeys.anthropic })(
				requestModel.modelId,
			);
		}

		if (requestModel.openRouterModelId.startsWith("x-ai")) {
			if (apiKeys.xai.trim() === "") {
				throw new Error("API Key for xAI not provided.");
			}
			return createXai({ apiKey: apiKeys.xai })(requestModel.modelId);
		}
	}

	throw new Error("No API key is configured for this model provider.");
};

const FAILED_UPLOAD_PLACEHOLDER =
	"https://placehold.co/600x400?text=Image+Upload+Failed";

const ALLOWED_TYPES = ["step-start", "file", "text", "reasoning"];

const extractBase64 = (dataUrl: string) => {
	const match = dataUrl.match(/base64,(.+)$/);
	return match ? match[1] : null;
};

const base64ToBytes = (base64: string) => {
	return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
};

const uploadImage = async (part: FileUIPart) => {
	const base64 = extractBase64(part.url);
	if (!base64) return null;

	const bytes = base64ToBytes(base64);
	const uploadUrl = await fetchAuthMutation(
		toConvexRef(api.messages.generateUploadUrl),
	);

	const result = await fetch(uploadUrl, {
		method: "POST",
		headers: { "Content-Type": part.mediaType },
		body: bytes,
	});

	if (!result.ok) throw new Error(`Upload failed: ${result.status}`);

	const { storageId } = await result.json();
	// This stores ownership and returns the URL in one authenticated mutation.
	const imageUrl = await fetchAuthMutation(
		toConvexRef(api.imageGenerations.create),
		{
			storageId,
		},
	);

	return { storageId, imageUrl };
};

// SAFETY: the "mediaType" in part check already proved the part is a
// FileUIPart, so the mediaType access cannot be on a non-file part.
const isImagePart = (
	part: UIMessagePart<UIDataTypes, UITools>,
): part is FileUIPart =>
	part.type === "file" &&
	"mediaType" in part &&
	(part as FileUIPart).mediaType?.startsWith("image/");

const processReasoningParts = (
	parts: UIMessagePart<UIDataTypes, UITools>[],
) => {
	return parts.map((part) => {
		if (part.type === "reasoning" && "text" in part) {
			const text = part.text;
			if (text.length > 1000) {
				return {
					type: "reasoning" as const,
					text: text.substring(0, 1000) + "...",
				};
			}
			return {
				type: "reasoning" as const,
				text,
			};
		}
		return part;
	});
};

const processMessageParts = async (
	allParts: UIMessagePart<UIDataTypes, UITools>[],
) => {
	const hasImages = allParts.some((part) => isImagePart(part));

	if (!hasImages) {
		return { partsToSave: allParts, success: true };
	}

	const filteredParts = allParts.filter((part) =>
		ALLOWED_TYPES.includes(part.type),
	);

	const parts = processReasoningParts(filteredParts);

	const processedParts = await Promise.all(
		parts.map(async (part) => {
			if (isImagePart(part)) {
				try {
					const uploadedImage = await uploadImage(part);
					if (!uploadedImage) {
						return null;
					}
					const { imageUrl } = uploadedImage;
					if (imageUrl) {
						return { ...part, url: imageUrl };
					}
				} catch (error) {
					console.error("Failed to upload image:", error);
					return { ...part, url: FAILED_UPLOAD_PLACEHOLDER };
				}
			}
			return part;
		}),
	);

	const partsToSave = processedParts.filter(
		(part): part is NonNullable<typeof part> => part !== null,
	);

	return { partsToSave };
};

const getTextAttachmentPromptPart = (part: FileUIPart) => {
	const textContent = getBaychatTextContent(part.providerMetadata?.baychat);
	if (textContent.trim() === "") {
		return null;
	}

	return {
		type: "text" as const,
		text: `Attached file: ${part.filename ?? "untitled"}\n\n${textContent}`,
	};
};

const transformMessagesForModel = (
	messages: CustomUIMessage[],
): CustomUIMessage[] =>
	messages.map((message) => {
		if (message.role !== "user") {
			return message;
		}

		const transformedParts: CustomUIMessage["parts"] = [];

		for (const part of message.parts) {
			if (part.type !== "file") {
				transformedParts.push(part);
				continue;
			}

			// SAFETY: malformed media types degrade to non-media, never crash.
			const mediaType = Schema.decodeUnknownOption(Schema.String)(
				part.mediaType,
			).pipe((_) => (_._tag === "Some" ? _.value : ""));
			// Treat malformed file parts as non-media instead of crashing.
			if (mediaType.startsWith("image/") || mediaType === "application/pdf") {
				transformedParts.push(part);
				continue;
			}

			const textPart = getTextAttachmentPromptPart(part);
			if (textPart) {
				transformedParts.push(textPart);
			}
		}

		return {
			...message,
			parts: transformedParts,
		};
	});

const chatRequestBodySchema = Schema.Struct({
	messages: Schema.Array(Schema.Unknown),
	model: Schema.Struct({
		name: Schema.String,
		openRouterModelId: Schema.String,
		modelId: Schema.String,
		isFree: Schema.Boolean,
		releasedAt: Schema.String,
	}),
	isWebSearchEnabled: Schema.Boolean,
	useOpenRouter: Schema.Boolean,
	chatId: Schema.optional(Schema.String),
	customSystemPrompt: Schema.optional(Schema.String),
});

const decodeChatRequestBody = Schema.decodeUnknownOption(
	chatRequestBodySchema,
	{
		onExcessProperty: "ignore",
	},
);

type ChatRequestBody = {
	messages: CustomUIMessage[];
	model: Model;
	isWebSearchEnabled: boolean;
	useOpenRouter: boolean;
	chatId?: string;
	customSystemPrompt?: string;
};

export const Route = createFileRoute("/api/chat")({
	server: {
		handlers: {
			POST: ({ request }) =>
				Effect.runPromise(
					chatProgram(request).pipe(
						// Normalize any failure into the chat error response shape.
						Effect.catch((error) => Effect.succeed(chatErrorResponse(error))),
					),
				),
		},
	},
});

const chatProgram = (request: Request) =>
	Effect.gen(function* () {
		const authData = yield* Effect.promise(() => getAuthUser());
		if (!authData) {
			return yield* Effect.fail(new Error("Invalid request"));
		}

		const rawBody = yield* Effect.promise(() => request.json());
		const decodedBody = decodeChatRequestBody(rawBody);
		if (decodedBody._tag === "None") {
			return yield* Effect.fail(new Error("Invalid request body"));
		}

		// SAFETY: the wire shape matches ChatRequestBody; only the messages
		// array is left loosely typed because AI SDK parts are heterogeneous.
		// oxlint-disable-next-line anti-slop/no-chained-type-assertions
		const chatRequestBody = decodedBody.value as unknown as ChatRequestBody;
		const {
			messages,
			model: requestModel,
			isWebSearchEnabled,
			useOpenRouter,
			chatId,
			customSystemPrompt,
		} = chatRequestBody;
		const authId = authData._id;
		if (!authId) {
			return yield* Effect.fail(new Error("Invalid authenticated user."));
		}

		const provider = getProviderForRequest(requestModel, useOpenRouter);
		const providerKey = provider
			? yield* Effect.promise(() => getProviderApiKey(authId, provider))
			: null;
		const apiKeys: ApiKeys = { ...defaultApiKeys };
		if (provider && providerKey) apiKeys[provider] = providerKey;
		const isTrial = !providerKey?.trim();

		if (isTrial && !process.env.OPENROUTER_TRIAL_API_KEY) {
			return yield* Effect.fail(
				new Error("Trial messaging is not configured."),
			);
		}

		let trialMessageReleased = false;
		let trialPeriodStartedAt: number | undefined;
		const releaseTrialMessage = () => {
			if (
				!isTrial ||
				trialMessageReleased ||
				trialPeriodStartedAt === undefined
			)
				return;
			trialMessageReleased = true;
			fetchAuthMutation(toConvexRef(api.trial.releaseMessage), {
				periodStartedAt: trialPeriodStartedAt,
			}).catch(() => {});
		};

		if (isTrial) {
			const reservation = yield* Effect.tryPromise(() =>
				fetchAuthMutation(toConvexRef(api.trial.reserveMessage), {
					modelId: requestModel.openRouterModelId,
				}),
			);
			trialPeriodStartedAt = reservation.periodStartedAt;
		}

		const modelToUse = yield* Effect.try(() =>
			resolveModelForRequest(
				requestModel,
				apiKeys,
				useOpenRouter,
				isWebSearchEnabled,
				isTrial,
			),
		).pipe(Effect.tapError(() => Effect.sync(releaseTrialMessage)));

		const finalSystemMessage = customSystemPrompt
			? `${systemMessage}\n\n${customSystemPrompt}`
			: systemMessage;

		const tools =
			isWebSearchEnabled &&
			!useOpenRouter &&
			requestModel.openRouterModelId.startsWith("google")
				? {
						// SAFETY: the Google provider SDK types this option more
						// narrowly than the generic Tool union streamText accepts.
						google_search: google.tools.googleSearch({}) as any,
					}
				: undefined;

		const modelMessages = yield* Effect.promise(() =>
			convertToModelMessages(
				// Failed responses are stored with their error reason and may
				// have no parts; they carry no content for the model.
				transformMessagesForModel(messages).filter(
					(message) => message.role !== "assistant" || message.parts.length > 0,
				),
			),
		);

		const result = streamText({
			model: modelToUse,
			system: finalSystemMessage,
			messages: modelMessages,
			temperature: 0.7,
			experimental_transform: smoothStream({ chunking: "line" }),
			abortSignal: request.signal,
			...(tools && { tools }),
		});

		return createUIMessageStreamResponse({
			stream: toUIMessageStream({
				stream: result.stream,
				tools,
				originalMessages: messages,
				sendReasoning: true,
				generateMessageId: generateRandomUUID,
				messageMetadata: ({ part }) => {
					if (part.type === "start") {
						return {
							modelId: requestModel.openRouterModelId,
							modelName: requestModel.name,
							createdAt: Date.now(),
						};
					}
					if (part.type === "finish") {
						return { totalTokens: part.totalUsage.totalTokens };
					}
				},
				sendSources: isWebSearchEnabled,
				onFinish: async ({ responseMessage, isAborted, outcome }) => {
					if (isAborted || request.signal.aborted) return;
					if (!chatId) return;

					// A failed outcome means the response never completed; keep
					// the normalized reason so it survives page refreshes.
					const generationError =
						outcome.status === "failed"
							? normalizeChatError(outcome.error).message
							: undefined;
					if (!generationError && responseMessage.parts.length === 0) return;

					// Process all parts (filter types, truncate reasoning, upload images)
					const { partsToSave } = await processMessageParts(
						responseMessage.parts,
					);

					// Save message to database
					await fetchAuthMutation(toConvexRef(api.messages.createMessage), {
						messageBody: {
							chatId,
							parts: JSON.stringify(partsToSave),
							role: "assistant",
							metadata: JSON.stringify(
								generationError
									? { ...responseMessage.metadata, generationError }
									: responseMessage.metadata,
							),
							sourceMessageId: responseMessage.id,
						},
					});
				},
				onError: (error) => {
					releaseTrialMessage();
					const chatError = normalizeChatError(error);
					console.error("toUIMessageStream error:", chatError.code, error);
					return chatError.message;
				},
			}),
			consumeSseStream: consumeStream,
		});
	});
