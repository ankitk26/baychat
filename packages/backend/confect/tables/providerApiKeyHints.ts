import { Table } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "../_generated/id";

export default Table.make(() =>
	Schema.Struct({
		userId: Id("users"),
		provider: Schema.Literals([
			"gemini",
			"openai",
			"anthropic",
			"openrouter",
			"xai",
		]),
		maskedHint: Schema.optional(Schema.String),
		updatedAt: Schema.Number,
	}),
).index("by_user_and_provider", ["userId", "provider"]);
