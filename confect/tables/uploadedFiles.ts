import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

// Ownership map for non-image files uploaded in prompts.
export default Table.make(() =>
	Schema.Struct({
		userId: Id("users"),
		storageId: Id("_storage"),
	}),
)
	.index("by_user", ["userId"])
	.index("by_storage_id", ["storageId"]);
