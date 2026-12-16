import type { UIMessage, UseChatHelpers } from "@ai-sdk/react";
import type { Ref } from "@confect/core";
import * as Schema from "effect/Schema";
import type { api } from "~/lib/confect-api";

// Create type for /api/chat request body's model
export type Model = {
	name: string;
	openRouterModelId: string;
	modelId: string;
	isFree: boolean;
	releasedAt: string;
};

// Model + isAvailable
export type ModelWithAvailability = Model & { isAvailable: boolean };
// Type for models list
export type ProviderGroup = {
	provider: string;
	key: string;
	models: Model[];
};

// Provider Group + isAvailable (decided after analyzing API Keys)
export interface ProviderGroupWithAvailability extends Omit<
	ProviderGroup,
	"models"
> {
	models: ModelWithAvailability[];
}

// API Keys type
export type ApiKeys = {
	gemini: string;
	openai: string;
	anthropic: string;
	openrouter: string;
	xai: string;
};

export const defaultApiKeys: ApiKeys = {
	gemini: "",
	openai: "",
	anthropic: "",
	openrouter: "",
	xai: "",
};

export type Provider = keyof ApiKeys;
export type ApiKeyStatus = Record<Provider, boolean>;

export type SidebarChatType = Ref.Returns<
	typeof api.chats.getPinnedChats
>[number];
export type SidebarFolder = Ref.Returns<
	typeof api.folders.getFoldersWithChats
>[number];

export const messageMetadataSchema = Schema.Struct({
	createdAt: Schema.optional(Schema.Number),
	modelId: Schema.optional(Schema.String),
	modelName: Schema.optional(Schema.String),
	totalTokens: Schema.optional(Schema.Number),
	// Set when response generation failed; cleared when the message is
	// retried successfully.
	generationError: Schema.optional(Schema.String),
});
export type MessageMetadata = typeof messageMetadataSchema.Type;
// system role not needed for now
export type CustomUIMessage = Omit<UIMessage<MessageMetadata>, "role"> & {
	role: "user" | "assistant";
};

export type ChatHistoryItem = {
	_id: string;
	_creationTime: number;
	title: string;
	isBranched: boolean;
};

export type AppFont = "font-mono" | "font-sans";

export type ChatSendMessageFunction =
	UseChatHelpers<CustomUIMessage>["sendMessage"];

export type ChatRegenerateFunction =
	UseChatHelpers<CustomUIMessage>["regenerate"];

export type TableOfContentsHeading = {
	text: string;
	depth: number;
	headingId: string;
};

export type TableOfContentsSection = {
	turnId: string;
	userPreview: string;
	assistantId?: string;
	headings: TableOfContentsHeading[];
};
