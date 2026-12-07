import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "./_generated/id";
import imageGenerationsTable from "./_generated/tables/imageGenerations";
import RequireUser from "./middleware/RequireUser.spec";

export default GroupSpec.make()
	.middleware(RequireUser)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getAll",
			returns: () => Schema.Array(imageGenerationsTable.Doc),
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "create",
			args: () => ({
				storageId: Id("_storage"),
				generatedImageUrl: Schema.optional(Schema.String),
			}),
			returns: () => Schema.String,
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "deleteImage",
			args: () => ({ storageId: Id("_storage") }),
			returns: () => Schema.Null,
		}),
	);
