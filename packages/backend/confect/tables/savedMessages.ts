import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

export default Table.make(() =>
	Schema.Struct({
		userId: Id("users"),
		chatId: Schema.String,
		chatTitle: Schema.String,
		messageId: Schema.String,
		role: Schema.Literals(["user", "assistant"]),
		parts: Schema.String,
		metadata: Schema.optional(Schema.String),
		// Creation time of the original chat message so saved user + assistant
		// messages can be replayed in the order they appeared in the chat.
		orderKey: Schema.Number,
		savedAt: Schema.Number,
		// When true the save survives its source chat being deleted.
		retained: Schema.optional(Schema.Boolean),
	}),
)
	.index("by_user", ["userId"])
	.index("by_user_and_chat", ["userId", "chatId"])
	.index("by_user_and_message", ["userId", "messageId"])
	.index("by_chat", ["chatId"]);
