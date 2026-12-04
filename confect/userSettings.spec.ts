import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import RequireUser from "./middleware/RequireUser.spec";

export default GroupSpec.make()
	.middleware(RequireUser)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getUseOpenRouter",
			returns: () => Schema.NullOr(Schema.Boolean),
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "setUseOpenRouter",
			args: () => ({ value: Schema.Boolean }),
			returns: () => Schema.Null,
		}),
	);
