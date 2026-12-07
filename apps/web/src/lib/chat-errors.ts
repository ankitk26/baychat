import * as Schema from "effect/Schema";

export type ChatErrorCode =
	| "trial_exhausted"
	| "missing_api_key"
	| "invalid_api_key"
	| "rate_limited"
	| "model_unavailable"
	| "provider_unavailable"
	| "unknown";

export class ChatError extends Error {
	readonly code: ChatErrorCode;
	readonly status: number;

	constructor(code: ChatErrorCode, message: string, status = 500) {
		super(message);
		this.name = "ChatError";
		this.code = code;
		this.status = status;
	}
}

// Caught values arrive untyped from throw sites; these schemas normalize
// whatever a provider or transport threw into the chat error domain.
const thrownStatusSchema = Schema.Struct({
	status: Schema.optional(Schema.Number),
});
const thrownStatusCodeSchema = Schema.Struct({
	statusCode: Schema.optional(Schema.Number),
});

const decodeStatus = Schema.decodeUnknownOption(thrownStatusSchema, {
	onExcessProperty: "ignore",
});
const decodeStatusCode = Schema.decodeUnknownOption(thrownStatusCodeSchema, {
	onExcessProperty: "ignore",
});

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- thrown values arrive untyped from providers; the schema below is the parser
const getStatus = (error: unknown): number | undefined => {
	const status = decodeStatus(error).pipe((opt) =>
		opt._tag === "Some" ? opt.value.status : undefined,
	);
	if (status !== undefined) return status;

	return decodeStatusCode(error).pipe((opt) =>
		opt._tag === "Some" ? opt.value.statusCode : undefined,
	);
};

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- thrown values arrive untyped from providers; Error inspection is the parser
const getErrorText = (error: unknown): string =>
	error instanceof Error ? error.message : String(error);

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- this function IS the parse boundary for thrown values
export const normalizeChatError = (error: unknown): ChatError => {
	if (error instanceof ChatError) return error;

	const message = getErrorText(error);
	const lowerMessage = message.toLowerCase();
	const resetDate = message.match(
		/Your trial resets on (\d{4}-\d{2}-\d{2})\./,
	)?.[1];

	if (message.includes("free messages")) {
		return new ChatError(
			"trial_exhausted",
			`You've used all 5 free messages. Your trial resets on ${resetDate ?? "your next reset date"}. Add your own API key to keep chatting.`,
			429,
		);
	}

	if (
		lowerMessage.includes("api key") &&
		lowerMessage.includes("not provided")
	) {
		return new ChatError("missing_api_key", message, 400);
	}

	const status = getStatus(error);

	if (
		status === 401 ||
		status === 403 ||
		lowerMessage.includes("unauthorized")
	) {
		return new ChatError(
			"invalid_api_key",
			"Your API key was rejected. Check or update it in Settings.",
			401,
		);
	}

	if (status === 429 || lowerMessage.includes("rate limit")) {
		return new ChatError(
			"rate_limited",
			"This provider is temporarily rate-limited. Please try again shortly.",
			429,
		);
	}

	if (
		lowerMessage.includes("model not found") ||
		lowerMessage.includes("model is not available") ||
		lowerMessage.includes("does not exist")
	) {
		return new ChatError(
			"model_unavailable",
			"This model is currently unavailable. Please try another model.",
			400,
		);
	}

	if (
		lowerMessage.includes("timeout") ||
		lowerMessage.includes("timed out") ||
		lowerMessage.includes("fetch failed") ||
		lowerMessage.includes("network")
	) {
		return new ChatError(
			"provider_unavailable",
			"The AI provider could not be reached. Please try again in a moment.",
			503,
		);
	}

	return new ChatError(
		"unknown",
		"Something went wrong while generating the response. Please try again.",
		500,
	);
};

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- normalizes untyped rejections at the response boundary
export const chatErrorResponse = (error: unknown): Response => {
	const chatError = normalizeChatError(error);
	return new Response(chatError.message, {
		status: chatError.status,
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
};
