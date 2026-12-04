import { Table } from "@confect/core";
import * as Schema from "effect/Schema";

export default Table.make(() =>
	Schema.Struct({
		parentChatUuid: Schema.String,
		uuid: Schema.String,
		isActive: Schema.Boolean,
		updatedTime: Schema.Number,
	}),
)
	.index("by_parent_chat", ["parentChatUuid"])
	.index("by_uuid", ["uuid"]);
