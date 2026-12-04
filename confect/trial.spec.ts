import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import RequireUser from "./middleware/RequireUser.spec";

export const TrialUsage = Schema.Struct({
	used: Schema.Number,
	limit: Schema.Number,
	remaining: Schema.Number,
	resetAt: Schema.NullOr(Schema.Number),
});

export const Reservation = Schema.Struct({
	remaining: Schema.Number,
	periodStartedAt: Schema.optional(Schema.Number),
});

export default GroupSpec.make()
	.middleware(RequireUser)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getUsage",
			returns: () => TrialUsage,
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "releaseMessage",
			args: () => ({ periodStartedAt: Schema.Number }),
			returns: () => Schema.Null,
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "reserveMessage",
			args: () => ({ modelId: Schema.String }),
			returns: () => Reservation,
		}),
	);
