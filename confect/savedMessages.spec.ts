import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "./_generated/id";
import RequireUser from "./middleware/RequireUser.spec";
import type { deleteSavedByChatInternal } from "./savedMessages";

/** A saved message as returned to clients: the stored doc minus `userId`. */
export const SavedMessage = Schema.Struct({
	_id: Id("savedMessages"),
	_creationTime: Schema.Number,
	chatId: Schema.String,
	chatTitle: Schema.String,
	messageId: Schema.String,
	role: Schema.Literals(["user", "assistant"]),
	parts: Schema.String,
	metadata: Schema.optional(Schema.String),
	orderKey: Schema.Number,
	savedAt: Schema.Number,
	retained: Schema.optional(Schema.Boolean),
});

export const SavedChatSummary = Schema.Struct({
	chatId: Schema.String,
	title: Schema.String,
	count: Schema.Number,
	lastSavedAt: Schema.Number,
});

const getSavedChatSummaries = FunctionSpec.publicQuery({
	name: "getSavedChatSummaries",
	returns: () => Schema.Array(SavedChatSummary),
}).middleware(RequireUser);
const getSavedMessagesByChat = FunctionSpec.publicQuery({
	name: "getSavedMessagesByChat",
	args: () => ({ chatId: Schema.String }),
	returns: () => Schema.Array(SavedMessage),
}).middleware(RequireUser);
const saveMessage = FunctionSpec.publicMutation({
	name: "saveMessage",
	args: () => ({
		chatId: Schema.String,
		messageId: Schema.String,
	}),
	returns: () => Id("savedMessages"),
}).middleware(RequireUser);
const getSavedMessageCount = FunctionSpec.publicQuery({
	name: "getSavedMessageCount",
	args: () => ({ chatId: Schema.String }),
	returns: () => Schema.Number,
}).middleware(RequireUser);
const isMessageSaved = FunctionSpec.publicQuery({
	name: "isMessageSaved",
	args: () => ({ messageId: Schema.String }),
	returns: () => Schema.Boolean,
}).middleware(RequireUser);
const unsaveMessage = FunctionSpec.publicMutation({
	name: "unsaveMessage",
	args: () => ({ messageId: Schema.String }),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const unsaveAllByChat = FunctionSpec.publicMutation({
	name: "unsaveAllByChat",
	args: () => ({ chatId: Schema.String }),
	returns: () => Schema.Null,
}).middleware(RequireUser);
const retainSavedByChat = FunctionSpec.publicMutation({
	name: "retainSavedByChat",
	args: () => ({ chatId: Schema.String }),
	returns: () => Schema.Null,
}).middleware(RequireUser);

export default GroupSpec.make()
	.addFunction(getSavedChatSummaries)
	.addFunction(getSavedMessagesByChat)
	.addFunction(saveMessage)
	.addFunction(getSavedMessageCount)
	.addFunction(isMessageSaved)
	.addFunction(unsaveMessage)
	.addFunction(unsaveAllByChat)
	.addFunction(retainSavedByChat)
	// Plain internal mutation: batched cleanup for the chat deletion cascade.
	// Retained saves are skipped so they survive chat deletion.
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof deleteSavedByChatInternal>()(
			"deleteSavedByChatInternal",
		),
	);
