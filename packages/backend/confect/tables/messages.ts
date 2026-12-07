import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

export default Table.make(() =>
	Schema.Struct({
		sourceMessageId: Schema.String,
		// The parent chat's uuid, not its document id.
		chatId: Schema.String,
		userId: Id("users"),
		parts: Schema.String,
		metadata: Schema.optional(Schema.String),
		role: Schema.Literals(["user", "assistant"]),
	}),
)
	.index("by_user_chat", ["chatId", "userId"])
	.index("by_user_and_role", ["userId", "role"])
	.index("by_chat", ["chatId"])
	.index("by_source_id", ["sourceMessageId"]);
