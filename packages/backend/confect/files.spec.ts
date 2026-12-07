import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "./_generated/id";
import RequireUser from "./middleware/RequireUser.spec";

export default GroupSpec.make()
	.middleware(RequireUser)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getFileUrl",
			args: () => ({ storageId: Id("_storage") }),
			returns: () => Schema.NullOr(Schema.String),
		}),
	)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getImageUrl",
			args: () => ({ storageId: Id("_storage") }),
			returns: () => Schema.NullOr(Schema.String),
		}),
	);
