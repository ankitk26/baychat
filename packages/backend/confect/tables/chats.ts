import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

export default Table.make(() =>
	Schema.Struct({
		uuid: Schema.String,
		title: Schema.String,
		userId: Id("users"),
		isPinned: Schema.Boolean,
		isBranched: Schema.Boolean,
		parentChatId: Schema.optional(Id("chats")),
		folderId: Schema.optional(Id("folders")),
		isArchived: Schema.Boolean,
	}),
)
	.index("by_chat_uuid", ["uuid"])
	.index("by_user", ["userId"])
	.index("by_user_and_pinned_and_folder_and_archived", [
		"userId",
		"isPinned",
		"folderId",
		"isArchived",
	])
	.index("by_user_and_archived", ["userId", "isArchived"])
	.index("by_folder_and_user", ["userId", "folderId"]);
