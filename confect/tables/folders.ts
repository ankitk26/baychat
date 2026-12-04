import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

export default Table.make(() =>
	Schema.Struct({
		title: Schema.String,
		userId: Id("users"),
		defaultModel: Schema.Struct({
			id: Schema.String,
			name: Schema.String,
		}),
	}),
).index("by_user", ["userId"]);
