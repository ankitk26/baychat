import type { Document } from "@confect/server";
import type schemaDefinition from "./schema";

/**
 * Decoded document from `chats`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type ChatsDoc = Document.Document<typeof schemaDefinition, "chats">;
/**
 * Decoded document from `folders`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type FoldersDoc = Document.Document<typeof schemaDefinition, "folders">;
/**
 * Decoded document from `imageGenerations`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type ImageGenerationsDoc = Document.Document<
	typeof schemaDefinition,
	"imageGenerations"
>;
/**
 * Decoded document from `messages`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type MessagesDoc = Document.Document<
	typeof schemaDefinition,
	"messages"
>;
/**
 * Decoded document from `pinnedModels`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type PinnedModelsDoc = Document.Document<
	typeof schemaDefinition,
	"pinnedModels"
>;
/**
 * Decoded document from `providerApiKeyHints`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type ProviderApiKeyHintsDoc = Document.Document<
	typeof schemaDefinition,
	"providerApiKeyHints"
>;
/**
 * Decoded document from `savedMessages`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type SavedMessagesDoc = Document.Document<
	typeof schemaDefinition,
	"savedMessages"
>;
/**
 * Decoded document from `sharedChats`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type SharedChatsDoc = Document.Document<
	typeof schemaDefinition,
	"sharedChats"
>;
/**
 * Decoded document from `trialUsage`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type TrialUsageDoc = Document.Document<
	typeof schemaDefinition,
	"trialUsage"
>;
/**
 * Decoded document from `uploadedFiles`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type UploadedFilesDoc = Document.Document<
	typeof schemaDefinition,
	"uploadedFiles"
>;
/**
 * Decoded document from `userTokenUsage`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type UserTokenUsageDoc = Document.Document<
	typeof schemaDefinition,
	"userTokenUsage"
>;
/**
 * Decoded document from `users`, including the system fields `_id` and
 * `_creationTime`.
 *
 * @category models
 */
export type UsersDoc = Document.Document<typeof schemaDefinition, "users">;

/**
 * Map from application table names to the decoded document types returned by the
 * database services. System tables are not included.
 *
 * @category models
 */
export interface Docs {
	chats: ChatsDoc;
	folders: FoldersDoc;
	imageGenerations: ImageGenerationsDoc;
	messages: MessagesDoc;
	pinnedModels: PinnedModelsDoc;
	providerApiKeyHints: ProviderApiKeyHintsDoc;
	savedMessages: SavedMessagesDoc;
	sharedChats: SharedChatsDoc;
	trialUsage: TrialUsageDoc;
	uploadedFiles: UploadedFilesDoc;
	userTokenUsage: UserTokenUsageDoc;
	users: UsersDoc;
}
