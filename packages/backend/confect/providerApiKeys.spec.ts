import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import RequireUser from "./middleware/RequireUser.spec";

export const ProviderName = Schema.Literals([
	"gemini",
	"openai",
	"anthropic",
	"openrouter",
	"xai",
]);

export const ConfiguredProvider = Schema.Struct({
	provider: ProviderName,
	maskedHint: Schema.NullOr(Schema.String),
});

const save = FunctionSpec.publicMutation({
	name: "save",
	args: () => ({ provider: ProviderName, value: Schema.String }),
	returns: () => Schema.Null,
}).middleware(RequireUser);

const remove = FunctionSpec.publicMutation({
	name: "remove",
	args: () => ({ provider: ProviderName }),
	returns: () => Schema.Boolean,
}).middleware(RequireUser);

const listConfigured = FunctionSpec.publicQuery({
	name: "listConfigured",
	returns: () => Schema.Array(ConfiguredProvider),
}).middleware(RequireUser);

export default GroupSpec.make()
	.addFunction(save)
	.addFunction(remove)
	.addFunction(listConfigured)
	// Internal query: called by the /internal/provider-api-key HTTP route
	// with the deployment-level internal secret.
	.addFunction(
		FunctionSpec.internalQuery({
			name: "getForServer",
			args: () => ({ authId: Schema.String, provider: ProviderName }),
			returns: () => Schema.NullOr(Schema.String),
		}),
	);
