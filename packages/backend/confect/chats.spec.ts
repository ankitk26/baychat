import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "./_generated/id";
import type {
	deleteChatsByFolder,
	deleteSharedChatsByParentChat,
} from "./chats";
import RequireUser from "./middleware/RequireUser.spec";

/**
 * The chat fields the sidebar renders, mirroring the old `selectChatFields`
 * server-side projection.
 */
export const ChatSummary = Schema.Struct({
	_id: Id("chats"),
	_creationTime: Schema.Number,
	uuid: Schema.String,
	title: Schema.String,
	isBranched: Schema.Boolean,
	folderId: Schema.optional(Id("folders")),
	isPinned: Schema.Boolean,
});

const ChatWithParent = Schema.Struct({
	...ChatSummary.fields,
	parentChat: Schema.NullOr(
		Schema.Struct({
			id: Schema.optional(Schema.String),
			uuid: Schema.optional(Schema.String),
			title: Schema.optional(Schema.String),
		}),
	),
});

const getChats = FunctionSpec.publicQuery({
	name: "getChats",
	returns: () => Schema.Array(ChatSummary),
}).middleware(RequireUser);
const getUnpinnedChats = FunctionSpec.publicQuery({
	name: "getUnpinnedChats",
	returns: () => Schema.Array(ChatWithParent),
}).middleware(RequireUser);
const getPinnedChats = FunctionSpec.publicQuery({
	name: "getPinnedChats",
	returns: () => Schema.Array(ChatWithParent),
}).middleware(RequireUser);
const getArchivedChats = FunctionSpec.publicQuery({
	name: "getArchivedChats",
	returns: () => Schema.Array(ChatSummary),
}).middleware(RequireUser);
const getChat = FunctionSpec.publicQuery({
	name: "getChat",
	args: () => ({ chatId: Schema.String }),
	returns: () => Schema.NullOr(ChatSummary),
}).middleware(RequireUser);
const createChat = FunctionSpec.publicMutation({
	name: "createChat",
	args: () => ({ uuid: Schema.String }),
	returns: () => Id("chats"),
}).middleware(RequireUser);
const updateChatTitle = FunctionSpec.publicMutation({
	name: "updateChatTitle",
	args: () => ({
		chat: Schema.Struct({
			chatId: Id("chats"),
			title: Schema.String,
		}),
	}),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const toggleChatPin = FunctionSpec.publicMutation({
	name: "toggleChatPin",
	args: () => ({ chatId: Id("chats") }),
	returns: () => Schema.Boolean,
}).middleware(RequireUser);
const setChatPin = FunctionSpec.publicMutation({
	name: "setChatPin",
	args: () => ({
		chat: Schema.Struct({
			chatId: Id("chats"),
			isPinned: Schema.Boolean,
		}),
	}),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const toggleChatArchive = FunctionSpec.publicMutation({
	name: "toggleChatArchive",
	args: () => ({ chatId: Id("chats") }),
	returns: () => Schema.Boolean,
}).middleware(RequireUser);
const archiveAll = FunctionSpec.publicMutation({
	name: "archiveAll",
	args: () => ({ chatIds: Schema.Array(Id("chats")) }),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const unarchiveAll = FunctionSpec.publicMutation({
	name: "unarchiveAll",
	args: () => ({ chatIds: Schema.Array(Id("chats")) }),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const deleteChat = FunctionSpec.publicMutation({
	name: "deleteChat",
	args: () => ({
		chatId: Id("chats"),
		keepSavedMessages: Schema.optional(Schema.Boolean),
	}),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const deleteAll = FunctionSpec.publicMutation({
	name: "deleteAll",
	returns: () => Schema.Null,
}).middleware(RequireUser);
const updateChatFolder = FunctionSpec.publicMutation({
	name: "updateChatFolder",
	args: () => ({
		chatId: Id("chats"),
		folderId: Schema.optional(Id("folders")),
	}),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const createSharedChat = FunctionSpec.publicMutation({
	name: "createSharedChat",
	args: () => ({
		chatId: Id("chats"),
		sharedChatUuid: Schema.String,
	}),
	returns: () => Schema.NullOr(Schema.String),
}).middleware(RequireUser);
const getSharedChatStatus = FunctionSpec.publicQuery({
	name: "getSharedChatStatus",
	args: () => ({ chatId: Id("chats") }),
	returns: () => Schema.NullOr(Schema.String),
}).middleware(RequireUser);
const syncSharedChat = FunctionSpec.publicMutation({
	name: "syncSharedChat",
	args: () => ({ chatId: Id("chats") }),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const branchOffChat = FunctionSpec.publicMutation({
	name: "branchOffChat",
	args: () => ({
		parentChatUuid: Schema.String,
		branchedChatUuid: Schema.String,
		lastMessage: Schema.Struct({
			id: Schema.String,
			role: Schema.Literals(["user", "assistant"]),
		}),
	}),
	returns: () => Schema.Null,
}).middleware(RequireUser);

export default GroupSpec.make()
	.addFunction(getChats)
	.addFunction(getUnpinnedChats)
	.addFunction(getPinnedChats)
	.addFunction(getArchivedChats)
	.addFunction(getChat)
	.addFunction(createChat)
	.addFunction(updateChatTitle)
	.addFunction(toggleChatPin)
	.addFunction(setChatPin)
	.addFunction(toggleChatArchive)
	.addFunction(archiveAll)
	.addFunction(unarchiveAll)
	.addFunction(deleteChat)
	.addFunction(deleteAll)
	.addFunction(updateChatFolder)
	.addFunction(createSharedChat)
	.addFunction(getSharedChatStatus)
	.addFunction(syncSharedChat)
	.addFunction(branchOffChat)
	// Plain Convex internal mutations: batched cleanup helpers for the chat
	// deletion cascade (the old convex-helpers trigger equivalents).
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof deleteSharedChatsByParentChat>()(
			"deleteSharedChatsByParentChat",
		),
	)
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof deleteChatsByFolder>()(
			"deleteChatsByFolder",
		),
	);
