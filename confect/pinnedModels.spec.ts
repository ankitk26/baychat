import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import RequireUser from "./middleware/RequireUser.spec";

export default GroupSpec.make()
	.middleware(RequireUser)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getPinnedModelIds",
			returns: () => Schema.Array(Schema.String),
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "togglePinnedModel",
			args: () => ({ modelId: Schema.String }),
			returns: () => Schema.Boolean,
		}),
	);
