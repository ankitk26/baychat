import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";

export default GroupSpec.make().addFunction(
	FunctionSpec.internalMutation({
		name: "migrateTokenUsageProviders",
		returns: () =>
			Schema.Struct({
				migrated: Schema.Number,
				skipped: Schema.Number,
			}),
	}),
);
