import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import refs from "./_generated/refs";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import {
	DatabaseReader,
	DatabaseWriter,
	Scheduler,
} from "./_generated/services";
import chatsTable from "./_generated/tables/chats";
import messagesTable from "./_generated/tables/messages";
import savedMessagesTable from "./_generated/tables/savedMessages";
import sharedChatsTable from "./_generated/tables/sharedChats";
import { deleteChatsByFolder, deleteSharedChatsByParentChat } from "./chats";
import chatsSpec from "./chats.spec";
import { generateRandomUUID } from "./lib/generate-random-uuid";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";

// Schedules the batched cleanup cascade for one deleted chat: messages,
// shared chat links, and un-retained saved messages. The old
// convex-helpers `Triggers` wrapper did this after every chat deletion.
const scheduleChatCascade = (
	scheduler: typeof Scheduler.Identifier,
	chatId: string,
) =>
	Effect.gen(function* () {
		yield* scheduler.runAfter(
			Duration.zero,
			refs.internal.messages.deleteMessagesByChat,
			{ chatId, cursor: null },
		);
		yield* scheduler.runAfter(
			Duration.zero,
			refs.internal.chats.deleteSharedChatsByParentChat,
			{ chatId, cursor: null },
		);
		yield* scheduler.runAfter(
			Duration.zero,
			refs.internal.savedMessages.deleteSavedByChatInternal,
			{ chatId, cursor: null },
		);
	});

const toSummary = (chat: typeof chatsTable.Doc.Type) => ({
	_id: chat._id,
	_creationTime: chat._creationTime,
	uuid: chat.uuid,
	title: chat.title,
	isBranched: chat.isBranched,
	folderId: chat.folderId,
	isPinned: chat.isPinned,
});

type ChatWithParent = ReturnType<typeof toSummary> & {
	parentChat: {
		id: string;
		uuid: string;
		title: string;
	} | null;
};

/**
 * Attaches the parent chat summary to branched chats. Parent documents are
 * fetched once per distinct id (branched chats often share a parent) and in
 * parallel, instead of one query per chat.
 */
export const withParents = (chats: ReadonlyArray<typeof chatsTable.Doc.Type>) =>
	Effect.gen(function* () {
		const reader = yield* DatabaseReader;

		const parentIds = new Set(
			chats.flatMap((chat) =>
				chat.isBranched && chat.parentChatId ? [chat.parentChatId] : [],
			),
		);

		const parentById = new Map<string, typeof chatsTable.Doc.Type>();
		if (parentIds.size > 0) {
			yield* Effect.all(
				[...parentIds].map((id) =>
					reader
						.table(chatsTable)
						.get(id)
						.pipe(
							Effect.option,
							Effect.map((option) => {
								if (option._tag === "Some") {
									parentById.set(id, option.value);
								}
							}),
						),
				),
				{ concurrency: "unbounded", discard: true },
			);
		}

		return chats.map((chat): ChatWithParent => {
			const parent =
				chat.isBranched && chat.parentChatId
					? parentById.get(chat.parentChatId)
					: undefined;

			return {
				...toSummary(chat),
				parentChat: parent
					? { id: parent._id, uuid: parent.uuid, title: parent.title }
					: null,
			};
		});
	});

export const withParent = (chat: typeof chatsTable.Doc.Type) =>
	Effect.map(withParents([chat]), (chats) => chats[0]);

const getChats = FunctionImpl.make(chatsSpec, "getChats", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		const chats = yield* reader
			.table(chatsTable)
			.index(
				"by_user_and_archived",
				(q) => q.eq("userId", user._id).eq("isArchived", false),
				"desc",
			)
			.collect();

		return chats.map(toSummary);
	}).pipe(Effect.orDie),
);

const getUnpinnedChats = FunctionImpl.make(chatsSpec, "getUnpinnedChats", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		const chats = yield* reader
			.table(chatsTable)
			.index(
				"by_user_and_pinned_and_folder_and_archived",
				(q) =>
					q
						.eq("userId", user._id)
						.eq("isPinned", false)
						.eq("folderId", undefined)
						.eq("isArchived", false),
				"desc",
			)
			.collect();

		return yield* withParents(chats);
	}).pipe(Effect.orDie),
);

const getPinnedChats = FunctionImpl.make(chatsSpec, "getPinnedChats", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		const chats = yield* reader
			.table(chatsTable)
			.index(
				"by_user_and_pinned_and_folder_and_archived",
				(q) =>
					q
						.eq("userId", user._id)
						.eq("isPinned", true)
						.eq("folderId", undefined)
						.eq("isArchived", false),
				"desc",
			)
			.collect();

		return yield* withParents(chats);
	}).pipe(Effect.orDie),
);

const getArchivedChats = FunctionImpl.make(chatsSpec, "getArchivedChats", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		const chats = yield* reader
			.table(chatsTable)
			.index(
				"by_user_and_archived",
				(q) => q.eq("userId", user._id).eq("isArchived", true),
				"desc",
			)
			.collect();

		return chats.map(toSummary);
	}).pipe(Effect.orDie),
);

const getChat = FunctionImpl.make(chatsSpec, "getChat", ({ chatId }) =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		const chat = yield* reader
			.table(chatsTable)
			.index("by_chat_uuid", (q) => q.eq("uuid", chatId))
			.first();

		if (chat._tag === "None" || chat.value.userId !== user._id) {
			return null;
		}

		return toSummary(chat.value);
	}).pipe(Effect.orDie),
);

const createChat = FunctionImpl.make(chatsSpec, "createChat", ({ uuid }) =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const writer = yield* DatabaseWriter;

		return yield* writer.table(chatsTable).insert({
			uuid,
			userId: user._id,
			title: "Generating title..",
			isPinned: false,
			isBranched: false,
			isArchived: false,
		});
	}).pipe(Effect.orDie),
);

const updateChatTitle = FunctionImpl.make(
	chatsSpec,
	"updateChatTitle",
	({ chat }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const existing = yield* reader.table(chatsTable).get(chat.chatId);
			if (existing.userId !== user._id) {
				return yield* Effect.die("Unauthorized request");
			}
			yield* writer.table(chatsTable).patch(chat.chatId, {
				title: chat.title,
			});
			return null;
		}).pipe(Effect.orDie),
);

const toggleChatPin = FunctionImpl.make(
	chatsSpec,
	"toggleChatPin",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const chat = yield* reader.table(chatsTable).get(chatId);
			if (chat.userId !== user._id) {
				return yield* Effect.die("Unauthorized request");
			}
			yield* writer.table(chatsTable).patch(chatId, {
				isPinned: !chat.isPinned,
			});
			return chat.isPinned;
		}).pipe(Effect.orDie),
);

const toggleChatArchive = FunctionImpl.make(
	chatsSpec,
	"toggleChatArchive",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const chat = yield* reader.table(chatsTable).get(chatId);
			if (chat.userId !== user._id) {
				return yield* Effect.die("Unauthorized request");
			}
			yield* writer.table(chatsTable).patch(chatId, {
				isArchived: !chat.isArchived,
			});
			return chat.isArchived;
		}).pipe(Effect.orDie),
);

const archiveAll = FunctionImpl.make(chatsSpec, "archiveAll", ({ chatIds }) =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;
		const writer = yield* DatabaseWriter;

		for (const chatId of chatIds) {
			const chat = yield* reader
				.table(chatsTable)
				.get(chatId)
				.pipe(Effect.option);
			if (chat._tag === "None" || chat.value.userId !== user._id) continue;
			yield* writer.table(chatsTable).patch(chatId, {
				isArchived: true,
			});
		}
		return null;
	}).pipe(Effect.orDie),
);

const unarchiveAll = FunctionImpl.make(
	chatsSpec,
	"unarchiveAll",
	({ chatIds }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			for (const chatId of chatIds) {
				const chat = yield* reader
					.table(chatsTable)
					.get(chatId)
					.pipe(Effect.option);
				if (chat._tag === "None" || chat.value.userId !== user._id) continue;
				yield* writer.table(chatsTable).patch(chatId, {
					isArchived: false,
				});
			}
			return null;
		}).pipe(Effect.orDie),
);

const deleteChat = FunctionImpl.make(chatsSpec, "deleteChat", (args) =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;
		const writer = yield* DatabaseWriter;
		const scheduler = yield* Scheduler;

		const chat = yield* reader.table(chatsTable).get(args.chatId);
		if (chat.userId !== user._id) {
			return yield* Effect.die("Unauthorized request");
		}

		if (args.keepSavedMessages) {
			// Flag the saves so the deletion cascade leaves them in place.
			const savedMessages = yield* reader
				.table(savedMessagesTable)
				.index("by_user_and_chat", (q) =>
					q.eq("userId", user._id).eq("chatId", chat.uuid),
				)
				.collect();

			for (const savedMessage of savedMessages) {
				yield* writer.table(savedMessagesTable).patch(savedMessage._id, {
					retained: true,
				});
			}
		}

		yield* writer.table(chatsTable).delete(args.chatId);
		yield* scheduleChatCascade(scheduler, chat.uuid);

		return null;
	}).pipe(Effect.orDie),
);

const deleteAll = FunctionImpl.make(chatsSpec, "deleteAll", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;
		const writer = yield* DatabaseWriter;
		const scheduler = yield* Scheduler;

		const chats = yield* reader
			.table(chatsTable)
			.index("by_user", (q) => q.eq("userId", user._id))
			.collect();

		for (const chat of chats) {
			yield* writer.table(chatsTable).delete(chat._id);
			yield* scheduleChatCascade(scheduler, chat.uuid);
		}
		return null;
	}).pipe(Effect.orDie),
);

const setChatPin = FunctionImpl.make(chatsSpec, "setChatPin", ({ chat }) =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;
		const writer = yield* DatabaseWriter;

		const existing = yield* reader.table(chatsTable).get(chat.chatId);
		if (existing.userId !== user._id) {
			return yield* Effect.die("Unauthorized request");
		}
		yield* writer.table(chatsTable).patch(chat.chatId, {
			isPinned: chat.isPinned,
		});
		return null;
	}).pipe(Effect.orDie),
);

const updateChatFolder = FunctionImpl.make(
	chatsSpec,
	"updateChatFolder",
	({ chatId, folderId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const chat = yield* reader.table(chatsTable).get(chatId);
			if (chat.userId !== user._id) {
				return yield* Effect.die("Unauthorized request");
			}
			yield* writer.table(chatsTable).patch(chatId, {
				folderId: folderId ?? undefined,
			});
			return null;
		}).pipe(Effect.orDie),
);

const createSharedChat = FunctionImpl.make(
	chatsSpec,
	"createSharedChat",
	({ chatId, sharedChatUuid }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const chat = yield* reader.table(chatsTable).get(chatId);
			if (chat.userId !== user._id) {
				return yield* Effect.die("Invalid request");
			}

			// check if an existing sharedChat already exists
			const sharedChat = yield* reader
				.table(sharedChatsTable)
				.index("by_parent_chat", (q) => q.eq("parentChatUuid", chat.uuid))
				.first();

			if (sharedChat._tag === "Some") {
				// if sharedChat is active, deactivate it
				yield* writer.table(sharedChatsTable).patch(sharedChat.value._id, {
					isActive: !sharedChat.value.isActive,
				});
				if (sharedChat.value.isActive) {
					return null;
				}
				return sharedChat.value.uuid;
			}

			// if no shared chat exists, then create one
			yield* writer.table(sharedChatsTable).insert({
				parentChatUuid: chat.uuid,
				isActive: true,
				uuid: sharedChatUuid,
				updatedTime: Date.now(),
			});

			return sharedChatUuid;
		}).pipe(Effect.orDie),
);

const getSharedChatStatus = FunctionImpl.make(
	chatsSpec,
	"getSharedChatStatus",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const chat = yield* reader
				.table(chatsTable)
				.get(chatId)
				.pipe(Effect.option);

			if (chat._tag === "None" || chat.value.userId !== user._id) {
				return yield* Effect.die("Unauthorized");
			}

			const sharedChat = yield* reader
				.table(sharedChatsTable)
				.index("by_parent_chat", (q) => q.eq("parentChatUuid", chat.value.uuid))
				.first();

			if (sharedChat._tag === "Some" && sharedChat.value.isActive) {
				return sharedChat.value.uuid;
			}
			return null;
		}).pipe(Effect.orDie),
);

const syncSharedChat = FunctionImpl.make(
	chatsSpec,
	"syncSharedChat",
	({ chatId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const chat = yield* reader
				.table(chatsTable)
				.get(chatId)
				.pipe(Effect.option);

			if (chat._tag === "None" || chat.value.userId !== user._id) {
				return yield* Effect.die("Unauthorized");
			}

			const sharedChat = yield* reader
				.table(sharedChatsTable)
				.index("by_parent_chat", (q) => q.eq("parentChatUuid", chat.value.uuid))
				.first();

			if (sharedChat._tag === "None") {
				return yield* Effect.die("No shared chat found");
			}

			yield* writer.table(sharedChatsTable).patch(sharedChat.value._id, {
				updatedTime: Date.now(),
			});
			return null;
		}).pipe(Effect.orDie),
);

const branchOffChat = FunctionImpl.make(
	chatsSpec,
	"branchOffChat",
	({ parentChatUuid, branchedChatUuid, lastMessage }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			// get the chat being branched
			const parentChat = yield* reader
				.table(chatsTable)
				.index("by_chat_uuid", (q) => q.eq("uuid", parentChatUuid))
				.first();

			// check if chat exists
			if (parentChat._tag === "None") {
				return yield* Effect.die("Invalid chat");
			}

			// create duplicate chat record with same details as original chat
			yield* writer.table(chatsTable).insert({
				isBranched: true, // flag = true
				isPinned: false,
				title: parentChat.value.title,
				userId: user._id,
				uuid: branchedChatUuid,
				parentChatId: parentChat.value._id,
				isArchived: false,
			});

			// get message at which chat was branched off
			const lastMessageDoc = yield* reader
				.table(messagesTable)
				.index("by_source_id", (q) => q.eq("sourceMessageId", lastMessage.id))
				.first();

			// throw error if message not found
			if (lastMessageDoc._tag === "None") {
				return yield* Effect.die("Message not found");
			}

			// get all messages before the message on which chat was branched off
			// exclude current message if last message is a user message
			const messagesTillBranchedMessage = yield* reader
				.table(messagesTable)
				.index("by_chat", (q) =>
					q
						.eq("chatId", parentChat.value.uuid)
						.lt("_creationTime", lastMessageDoc.value._creationTime),
				)
				.collect();

			// the assistant message the user branched at is included
			const messagesWithAssistant =
				lastMessage.role === "assistant"
					? [
							...messagesTillBranchedMessage,
							...(yield* reader
								.table(messagesTable)
								.index("by_chat", (q) =>
									q
										.eq("chatId", parentChat.value.uuid)
										.lte("_creationTime", lastMessageDoc.value._creationTime),
								)
								.collect()
								.pipe(
									Effect.map((all) =>
										all.filter(
											(message) =>
												message._creationTime ===
												lastMessageDoc.value._creationTime,
										),
									),
								)),
						]
					: messagesTillBranchedMessage;

			// insert parent chat's messages but for new branchedChat
			for (const message of messagesWithAssistant) {
				const newMessageId = generateRandomUUID();

				yield* writer.table(messagesTable).insert({
					chatId: branchedChatUuid,
					parts: message.parts,
					role: message.role,
					metadata: message.metadata,
					userId: user._id,
					sourceMessageId: newMessageId,
				});
			}
			return null;
		}).pipe(Effect.orDie),
);

const impls = Layer.mergeAll(
	getChats,
	getUnpinnedChats,
	getPinnedChats,
	getArchivedChats,
	getChat,
	createChat,
	updateChatTitle,
	toggleChatPin,
	setChatPin,
	toggleChatArchive,
	archiveAll,
	unarchiveAll,
	deleteChat,
	deleteAll,
	updateChatFolder,
	createSharedChat,
	getSharedChatStatus,
	syncSharedChat,
	branchOffChat,
	FunctionImpl.make(
		chatsSpec,
		"deleteSharedChatsByParentChat",
		deleteSharedChatsByParentChat,
	),
	FunctionImpl.make(chatsSpec, "deleteChatsByFolder", deleteChatsByFolder),
);

export default GroupImpl.make(chatsSpec).pipe(
	Layer.provide(RequireUserImpl),
	Layer.provide(impls),
	GroupImpl.finalize,
);
