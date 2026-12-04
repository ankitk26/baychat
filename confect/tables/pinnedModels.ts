import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

export default Table.make(() =>
	Schema.Struct({
		userId: Id("users"),
		modelId: Schema.String,
	}),
)
	.index("by_user", ["userId"])
	.index("by_user_and_model", ["userId", "modelId"]);
