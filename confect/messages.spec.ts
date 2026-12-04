import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "./_generated/id";
import sharedChatsTable from "./_generated/tables/sharedChats";
import type { deleteMessagesByChat } from "./messages";
import RequireUser from "./middleware/RequireUser.spec";

/** A chat message as returned to clients: the stored doc minus `userId`. */
export const StoredMessage = Schema.Struct({
	_id: Id("messages"),
	_creationTime: Schema.Number,
	sourceMessageId: Schema.String,
	chatId: Schema.String,
	parts: Schema.String,
	metadata: Schema.optional(Schema.String),
	role: Schema.Literals(["user", "assistant"]),
});

export const TokenUsageStat = Schema.Struct({
	model: Schema.String,
	provider: Schema.String,
	tokens: Schema.Number,
});

const getMessages = FunctionSpec.publicQuery({
	name: "getMessages",
	args: () => ({ chatId: Schema.String }),
	returns: () => Schema.Array(StoredMessage),
}).middleware(RequireUser);

const createMessage = FunctionSpec.publicMutation({
	name: "createMessage",
	args: () => ({
		messageBody: Schema.Struct({
			sourceMessageId: Schema.String,
			chatId: Schema.String,
			parts: Schema.String,
			role: Schema.Literals(["user", "assistant"]),
			metadata: Schema.optional(Schema.String),
		}),
	}),
	returns: () => Schema.String,
}).middleware(RequireUser);

const deleteMessagesByTimestamp = FunctionSpec.publicMutation({
	name: "deleteMessagesByTimestamp",
	args: () => ({
		currentMessageSourceId: Schema.String,
		chatId: Schema.String,
		deleteCurrentMessage: Schema.Boolean,
	}),
	returns: () => Schema.Null,
}).middleware(RequireUser);

const tokensByModel = FunctionSpec.publicQuery({
	name: "tokensByModel",
	returns: () => Schema.Array(TokenUsageStat),
}).middleware(RequireUser);

export default GroupSpec.make()
	.addFunction(getMessages)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getSharedChatMessages",
			args: () => ({ sharedChatUuid: Schema.String }),
			returns: () =>
				Schema.NullOr(
					Schema.Struct({
						sharedChat: sharedChatsTable.Doc,
						messages: Schema.Array(StoredMessage),
						parentChatTitle: Schema.optional(Schema.String),
					}),
				),
		}),
	)
	.addFunction(createMessage)
	.addFunction(deleteMessagesByTimestamp)
	.addFunction(tokensByModel)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "generateUploadUrl",
			returns: () => Schema.String,
		}),
	)
	// Plain internal mutation: batched cleanup for the chat deletion cascade.
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof deleteMessagesByChat>()(
			"deleteMessagesByChat",
		),
	);
