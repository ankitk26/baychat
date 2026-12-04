import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

export default Table.make(() =>
	Schema.Struct({
		userId: Id("users"),
		model: Schema.String,
		provider: Schema.String,
		tokens: Schema.Number,
	}),
).index("by_user_and_model", ["userId", "model"]);
