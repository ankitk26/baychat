import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { DatabaseReader, DatabaseWriter } from "./_generated/services";
import chatsTable from "./_generated/tables/chats";
import messagesTable from "./_generated/tables/messages";
import savedMessagesTable from "./_generated/tables/savedMessages";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";
import { deleteSavedByChatInternal } from "./savedMessages";
import savedMessagesSpec, { SavedChatSummary } from "./savedMessages.spec";

const toSavedMessage = (savedMessage: typeof savedMessagesTable.Doc.Type) => ({
	_id: savedMessage._id,
	_creationTime: savedMessage._creationTime,
	chatId: savedMessage.chatId,
	chatTitle: savedMessage.chatTitle,
	messageId: savedMessage.messageId,
	role: savedMessage.role,
	parts: savedMessage.parts,
	metadata: savedMessage.metadata,
	orderKey: savedMessage.orderKey,
	savedAt: savedMessage.savedAt,
	retained: savedMessage.retained,
});

// Groups a user's saved messages by their source chat so /saved-messages can
// render one block per chat. Saves whose chat no longer exists are removed.
const getSavedChatSummaries = FunctionImpl.make(
	savedMessagesSpec,
	"getSavedChatSummaries",
	() =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const savedMessages = yield* reader
				.table(savedMessagesTable)
				.index("by_user", (q) => q.eq("userId", user._id))
				.collect();

			const summaries = new Map<
				string,
				{
					chatId: string;
					title: string;
					count: number;
					lastSavedAt: number;
				}
			>();

			// Fetch each distinct source chat once (in parallel) instead of one
			// lookup per saved message.
			const chatIds = [...new Set(savedMessages.map((m) => m.chatId))];
			const chatByUuid = new Map<string, typeof chatsTable.Doc.Type>();
			if (chatIds.length > 0) {
				yield* Effect.all(
					chatIds.map((chatId) =>
						reader
							.table(chatsTable)
							.index("by_chat_uuid", (q) => q.eq("uuid", chatId))
							.first()
							.pipe(
								Effect.map((option) => {
									if (option._tag === "Some") {
										chatByUuid.set(chatId, option.value);
									}
								}),
							),
					),
					{ concurrency: "unbounded", discard: true },
				);
			}

			for (const savedMessage of savedMessages) {
				const chat = chatByUuid.get(savedMessage.chatId);

				// The source chat was deleted; retained saves are kept and shown
				// under their stored title, while un-retained ones await the
				// chat-deletion cleanup and are skipped here.
				if (!chat) {
					if (!savedMessage.retained) {
						continue;
					}
					const existing = summaries.get(savedMessage.chatId);
					summaries.set(savedMessage.chatId, {
						chatId: savedMessage.chatId,
						title: savedMessage.chatTitle,
						count: (existing?.count ?? 0) + 1,
						lastSavedAt: Math.max(
							existing?.lastSavedAt ?? 0,
							savedMessage.savedAt,
						),
					});
					continue;
				}

				const existing = summaries.get(savedMessage.chatId);
				summaries.set(savedMessage.chatId, {
					chatId: savedMessage.chatId,
					title: chat.title,
					count: (existing?.count ?? 0) + 1,
					lastSavedAt: Math.max(
						existing?.lastSavedAt ?? 0,
						savedMessage.savedAt,
					),
				});
			}

			return [...summaries.values()].sort(
				(a, b) => b.lastSavedAt - a.lastSavedAt,
			) satisfies Array<typeof SavedChatSummary.Type>;
		}).pipe(Effect.orDie),
);

// Returns saved messages of one chat ordered by the creation time of the
// original chat messages, so user + assistant saves replay in chat order.
const getSavedMessagesByChat = FunctionImpl.make(
	savedMessagesSpec,
	"getSavedMessagesByChat",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const savedMessages = yield* reader
				.table(savedMessagesTable)
				.index("by_user_and_chat", (q) =>
					q.eq("userId", user._id).eq("chatId", chatId),
				)
				.collect();

			return [...savedMessages]
				.sort((a, b) => a.orderKey - b.orderKey)
				.map(toSavedMessage);
		}).pipe(Effect.orDie),
);

// Saves a copy of a chat message. Idempotent per message: re-saving
// returns the existing saved doc instead of duplicating it.
const saveMessage = FunctionImpl.make(
	savedMessagesSpec,
	"saveMessage",
	({ chatId, messageId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const chat = yield* reader
				.table(chatsTable)
				.index("by_chat_uuid", (q) => q.eq("uuid", chatId))
				.first();

			if (chat._tag === "None" || chat.value.userId !== user._id) {
				return yield* Effect.die("Unauthorized request");
			}

			const chatMessage = yield* reader
				.table(messagesTable)
				.index("by_source_id", (q) => q.eq("sourceMessageId", messageId))
				.first();

			if (
				chatMessage._tag === "None" ||
				chatMessage.value.userId !== user._id
			) {
				return yield* Effect.die("Invalid message");
			}

			const existingSaved = yield* reader
				.table(savedMessagesTable)
				.index("by_user_and_message", (q) =>
					q.eq("userId", user._id).eq("messageId", messageId),
				)
				.first();

			if (existingSaved._tag === "Some") {
				return existingSaved.value._id;
			}

			return yield* writer.table(savedMessagesTable).insert({
				userId: user._id,
				chatId,
				chatTitle: chat.value.title,
				messageId,
				role: chatMessage.value.role,
				parts: chatMessage.value.parts,
				metadata: chatMessage.value.metadata,
				// Creation time of the original chat message; keeps user + assistant
				// saves interleaved in the order they appear in the chat.
				orderKey: chatMessage.value._creationTime,
				savedAt: Date.now(),
			});
		}).pipe(Effect.orDie),
);

// Lightweight count used by the delete-chat warning.
const getSavedMessageCount = FunctionImpl.make(
	savedMessagesSpec,
	"getSavedMessageCount",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const savedMessages = yield* reader
				.table(savedMessagesTable)
				.index("by_user_and_chat", (q) =>
					q.eq("userId", user._id).eq("chatId", chatId),
				)
				.collect();

			return savedMessages.length;
		}).pipe(Effect.orDie),
);

const isMessageSaved = FunctionImpl.make(
	savedMessagesSpec,
	"isMessageSaved",
	({ messageId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const savedMessage = yield* reader
				.table(savedMessagesTable)
				.index("by_user_and_message", (q) =>
					q.eq("userId", user._id).eq("messageId", messageId),
				)
				.first();

			return savedMessage._tag === "Some";
		}).pipe(Effect.orDie),
);

const unsaveMessage = FunctionImpl.make(
	savedMessagesSpec,
	"unsaveMessage",
	({ messageId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const savedMessage = yield* reader
				.table(savedMessagesTable)
				.index("by_user_and_message", (q) =>
					q.eq("userId", user._id).eq("messageId", messageId),
				)
				.first();

			if (savedMessage._tag === "None") {
				return yield* Effect.die("Saved message not found");
			}

			yield* writer.table(savedMessagesTable).delete(savedMessage.value._id);
			return null;
		}).pipe(Effect.orDie),
);

const unsaveAllByChat = FunctionImpl.make(
	savedMessagesSpec,
	"unsaveAllByChat",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const savedMessages = yield* reader
				.table(savedMessagesTable)
				.index("by_user_and_chat", (q) =>
					q.eq("userId", user._id).eq("chatId", chatId),
				)
				.collect();

			for (const savedMessage of savedMessages) {
				yield* writer.table(savedMessagesTable).delete(savedMessage._id);
			}
			return null;
		}).pipe(Effect.orDie),
);

// Marks all saved messages of a chat as retained so they survive the
// chat's deletion cascade.
const retainSavedByChat = FunctionImpl.make(
	savedMessagesSpec,
	"retainSavedByChat",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const savedMessages = yield* reader
				.table(savedMessagesTable)
				.index("by_user_and_chat", (q) =>
					q.eq("userId", user._id).eq("chatId", chatId),
				)
				.collect();

			for (const savedMessage of savedMessages) {
				yield* writer.table(savedMessagesTable).patch(savedMessage._id, {
					retained: true,
				});
			}
			return null;
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(savedMessagesSpec).pipe(
	Layer.provide(getSavedChatSummaries),
	Layer.provide(getSavedMessagesByChat),
	Layer.provide(saveMessage),
	Layer.provide(getSavedMessageCount),
	Layer.provide(isMessageSaved),
	Layer.provide(unsaveMessage),
	Layer.provide(unsaveAllByChat),
	Layer.provide(retainSavedByChat),
	Layer.provide(
		FunctionImpl.make(
			savedMessagesSpec,
			"deleteSavedByChatInternal",
			deleteSavedByChatInternal,
		),
	),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);
