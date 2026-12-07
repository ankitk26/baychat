import { Table } from "@confect/core";
import * as Schema from "effect/Schema";

export default Table.make(() =>
	Schema.Struct({
		email: Schema.String,
		updatedAtTime: Schema.Number,
		authId: Schema.String,
		useOpenRouter: Schema.optional(Schema.Boolean),
	}),
).index("by_auth", ["authId"]);
