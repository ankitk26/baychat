import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

export default Table.make(() =>
	Schema.Struct({
		userId: Id("users"),
		// Kept for compatibility with the original monthly trial records.
		month: Schema.String,
		messages: Schema.Number,
		periodStartedAt: Schema.optional(Schema.Number),
		resetAt: Schema.optional(Schema.Number),
	}),
)
	.index("by_user_and_month", ["userId", "month"])
	.index("by_user", ["userId"]);
