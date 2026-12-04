import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { z } from "zod";
import { getConvexStorageId } from "~/lib/part-metadata";
import type { Id } from "../convex/_generated/dataModel";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { DatabaseReader, DatabaseWriter, Storage } from "./_generated/services";
import chatsTable from "./_generated/tables/chats";
import messagesTable from "./_generated/tables/messages";
import sharedChatsTable from "./_generated/tables/sharedChats";
import uploadedFilesTable from "./_generated/tables/uploadedFiles";
import userTokenUsageTable from "./_generated/tables/userTokenUsage";
import { deleteMessagesByChat } from "./messages";
import messagesSpec, { StoredMessage } from "./messages.spec";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";

const parseJsonArray = (value: string) => {
	try {
		const parsed: unknown = JSON.parse(value);
		return Array.isArray(parsed) ? parsed : null;
	} catch {
		// Keep malformed legacy data readable instead of failing the whole query.
		return null;
	}
};

// The stored shape of a file part with a Convex storage reference in its
// provider metadata, written by the upload flow.
const convexFilePartSchema = z.looseObject({
	type: z.literal("file"),
	// The Convex storage reference inside is decoded by
	// getConvexStorageId at the hydration boundary.
	providerMetadata: z
		.looseObject({
			convex: z
				.looseObject({ storageId: z.string() })
				.nullish()
				.catch(undefined),
		})
		.nullish()
		.catch(undefined),
});

const parseStoredParts = (value: string) => {
	const parsed = parseJsonArray(value);
	if (!parsed) {
		return null;
	}
	return parsed.map((part) => ({
		raw: part,
		file: convexFilePartSchema.nullable().catch(null).parse(part),
	}));
};

/** Collects the distinct storage ids referenced by parsed parts. */
const collectStorageIds = (
	parts: ReadonlyArray<{
		raw: unknown;
		file: {
			providerMetadata?:
				| { convex?: { storageId?: string } | null | undefined }
				| null
				| undefined;
		} | null;
	}>,
) =>
	new Set(
		parts
			.flatMap(({ file }) =>
				file ? [getConvexStorageId(file.providerMetadata?.convex)] : [],
			)
			.filter((id): id is string => id !== undefined),
	);

/** Rebuilds one stored parts string, attaching fresh URLs from the map. */
const rebuildParts = (
	parts: ReadonlyArray<{
		raw: unknown;
		file: {
			providerMetadata?:
				| { convex?: { storageId?: string } | null | undefined }
				| null
				| undefined;
		} | null;
	}>,
	urlById: ReadonlyMap<string, URL>,
) =>
	JSON.stringify(
		parts.map(({ raw, file }) => {
			if (!file) {
				// SAFETY: non-file or malformed legacy parts pass through
				// unchanged, exactly as stored.
				return raw;
			}

			const storageId = getConvexStorageId(file.providerMetadata?.convex);
			const freshUrl = storageId ? urlById.get(storageId) : undefined;
			if (!freshUrl) {
				// SAFETY: parts without a Convex storage reference (or whose
				// blob is gone) pass through unchanged.
				return raw;
			}

			return { ...file, url: freshUrl.toString() };
		}),
	);

/**
 * Hydrates file parts for a batch of messages: every distinct blob is looked
 * up once (parallel messages often share attachments) and all lookups run in
 * parallel.
 */
const hydrateMessages = (
	messages: ReadonlyArray<typeof messagesTable.Doc.Type>,
) =>
	Effect.gen(function* () {
		const storage = yield* Storage;

		const parsedAll = messages.map((message) => ({
			message,
			parts: parseStoredParts(message.parts),
		}));

		const storageIds = new Set<string>();
		for (const { parts } of parsedAll) {
			if (!parts) continue;
			for (const id of collectStorageIds(parts)) {
				storageIds.add(id);
			}
		}

		const urlById = new Map<string, URL>();
		if (storageIds.size > 0) {
			yield* Effect.all(
				[...storageIds].map((storageId) =>
					// SAFETY: the id comes from file part metadata written by the
					// Convex storage upload flow, so it is a valid storage id.
					storage.getUrl(storageId as Id<"_storage">).pipe(
						// A missing blob keeps the stored part as-is, matching
						// the old null-URL behavior.
						Effect.catchTag("BlobNotFoundError", () => Effect.succeed(null)),
						Effect.map((url) => {
							if (url) {
								urlById.set(storageId, url);
							}
						}),
					),
				),
				{ concurrency: "unbounded", discard: true },
			);
		}

		return yield* Effect.all(
			parsedAll.map(({ message, parts }) =>
				Effect.succeed(
					toStoredMessage(
						message,
						parts ? rebuildParts(parts, urlById) : message.parts,
					),
				),
			),
			{ concurrency: "unbounded" },
		);
	});

const toStoredMessage = (
	message: typeof messagesTable.Doc.Type,
	parts: string,
) => ({
	_id: message._id,
	_creationTime: message._creationTime,
	sourceMessageId: message.sourceMessageId,
	chatId: message.chatId,
	parts,
	metadata: message.metadata,
	role: message.role,
});

const getMessages = FunctionImpl.make(
	messagesSpec,
	"getMessages",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const messages = yield* reader
				.table(messagesTable)
				.index(
					"by_user_chat",
					(q) => q.eq("chatId", chatId).eq("userId", user._id),
					"asc",
				)
				.collect();

			return yield* hydrateMessages(messages);
		}).pipe(Effect.orDie),
);

const getSharedChatMessages = FunctionImpl.make(
	messagesSpec,
	"getSharedChatMessages",
	({ sharedChatUuid }) =>
		Effect.gen(function* () {
			const reader = yield* DatabaseReader;

			const sharedChat = yield* reader
				.table(sharedChatsTable)
				.index("by_uuid", (q) => q.eq("uuid", sharedChatUuid))
				.first();

			if (sharedChat._tag === "None" || !sharedChat.value.isActive) {
				return null;
			}

			const parentChat = yield* reader
				.table(chatsTable)
				.index("by_chat_uuid", (q) =>
					q.eq("uuid", sharedChat.value.parentChatUuid),
				)
				.first();

			const messages = yield* reader
				.table(messagesTable)
				.index(
					"by_chat",
					(q) =>
						q
							.eq("chatId", sharedChat.value.parentChatUuid)
							.lte("_creationTime", sharedChat.value.updatedTime),
					"asc",
				)
				.collect();

			return {
				sharedChat: sharedChat.value,
				messages: yield* hydrateMessages(messages),
				parentChatTitle:
					parentChat._tag === "Some" ? parentChat.value.title : undefined,
			};
		}).pipe(Effect.orDie),
);

const createMessage = FunctionImpl.make(
	messagesSpec,
	"createMessage",
	({ messageBody }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const parsedParts = parseStoredParts(messageBody.parts);

			if (parsedParts) {
				for (const { file } of parsedParts) {
					const storageId = file
						? getConvexStorageId(file.providerMetadata?.convex)
						: undefined;
					if (!storageId) {
						continue;
					}

					// Record attachment ownership once so URL lookups can authorize
					// by storageId.
					// SAFETY: the id comes from file part metadata written by the
					// Convex storage upload flow, so it is a valid storage id.
					const existingFile = yield* reader
						.table(uploadedFilesTable)
						.get("by_storage_id", storageId as Id<"_storage">)
						.pipe(Effect.option);

					if (existingFile._tag === "None") {
						// SAFETY: the id comes from file part metadata written by
						// the Convex storage upload flow.
						yield* writer.table(uploadedFilesTable).insert({
							userId: user._id,
							storageId: storageId as Id<"_storage">,
						});
					}
				}
			}

			yield* writer.table(messagesTable).insert({
				sourceMessageId: messageBody.sourceMessageId,
				chatId: messageBody.chatId,
				parts: messageBody.parts,
				role: messageBody.role,
				userId: user._id,
				metadata: messageBody.metadata,
			});

			// below logic is required to handle tokens generated while regeneration
			if (messageBody.role === "assistant") {
				const metadataSchema = z.looseObject({
					modelName: z.string(),
					modelId: z.string(),
					totalTokens: z.number().catch(0),
				});
				// Malformed legacy metadata simply skips token accounting.
				const parsedMetadata = (() => {
					try {
						return metadataSchema.parse(
							JSON.parse(messageBody.metadata ?? "null"),
						);
					} catch {
						return undefined;
					}
				})();

				if (parsedMetadata) {
					const {
						modelName: modelUsedName,
						modelId,
						totalTokens,
					} = parsedMetadata;
					const modelIdPrefix = modelId.split("/")[0];
					const modelProvider =
						modelIdPrefix === "bytedance-seed" ? "byteDance" : modelIdPrefix;

					// Only process if tokens is a valid positive number
					if (totalTokens > 0) {
						const modelTokenDoc = yield* reader
							.table(userTokenUsageTable)
							.index("by_user_and_model", (q) =>
								q.eq("userId", user._id).eq("model", modelUsedName),
							)
							.first();

						if (modelTokenDoc._tag === "Some") {
							yield* writer
								.table(userTokenUsageTable)
								.patch(modelTokenDoc.value._id, {
									tokens: modelTokenDoc.value.tokens + totalTokens,
									provider: modelProvider,
								});
						} else {
							yield* writer.table(userTokenUsageTable).insert({
								userId: user._id,
								model: modelUsedName,
								provider: modelProvider,
								tokens: totalTokens,
							});
						}
					}
				}
			}

			return messageBody.chatId;
		}).pipe(Effect.orDie),
);

const deleteMessagesByTimestamp = FunctionImpl.make(
	messagesSpec,
	"deleteMessagesByTimestamp",
	({ currentMessageSourceId, chatId, deleteCurrentMessage }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const currentMessage = yield* reader
				.table(messagesTable)
				.index("by_source_id", (q) =>
					q.eq("sourceMessageId", currentMessageSourceId),
				)
				.first();

			if (currentMessage._tag === "None") {
				return yield* Effect.die("Invalid message");
			}

			if (currentMessage.value.userId !== user._id) {
				return yield* Effect.die("Unauthorized access");
			}

			const messagesAfterCurrentMessage = yield* reader
				.table(messagesTable)
				.index("by_chat", (q) =>
					q
						.eq("chatId", chatId)
						.gt("_creationTime", currentMessage.value._creationTime),
				)
				.collect();

			// if message is a user message, don't delete current message
			const messagesToDelete = deleteCurrentMessage
				? [
						...messagesAfterCurrentMessage.filter(
							(message) =>
								message._creationTime !== currentMessage.value._creationTime,
						),
						currentMessage.value,
					]
				: messagesAfterCurrentMessage;

			for (const message of messagesToDelete) {
				yield* writer.table(messagesTable).delete(message._id);
			}
			return null;
		}).pipe(Effect.orDie),
);

const tokensByModel = FunctionImpl.make(messagesSpec, "tokensByModel", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		const stats = yield* reader
			.table(userTokenUsageTable)
			.index("by_user_and_model", (q) => q.eq("userId", user._id))
			.collect();

		return stats
			.filter((stat) => Number.isFinite(stat.tokens))
			.sort((a, b) => b.tokens - a.tokens)
			.map(({ model, provider, tokens }) => ({ model, provider, tokens }));
	}).pipe(Effect.orDie),
);

const generateUploadUrl = FunctionImpl.make(
	messagesSpec,
	"generateUploadUrl",
	() =>
		Effect.gen(function* () {
			const storage = yield* Storage;
			const url = yield* storage.generateUploadUrl;
			return url.toString();
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(messagesSpec).pipe(
	Layer.provide(getMessages),
	Layer.provide(getSharedChatMessages),
	Layer.provide(createMessage),
	Layer.provide(deleteMessagesByTimestamp),
	Layer.provide(tokensByModel),
	Layer.provide(generateUploadUrl),
	Layer.provide(
		FunctionImpl.make(
			messagesSpec,
			"deleteMessagesByChat",
			deleteMessagesByChat,
		),
	),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);

// Re-exported so the generated module keeps the StoredMessage schema in the
// client bundle next to its ref.
export { StoredMessage };
