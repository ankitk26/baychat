import {
	ConvexFunctionDefinitions,
	RegisteredConvexFunction,
	type RegisteredFunctions,
} from "@confect/server";
import groupLayer from "../../trial.impl";
import tableNames from "../tableNames";

const forward =
	<Ctx, Args, Returns>(handler: (ctx: Ctx, args: Args) => Promise<Returns>) =>
	(ctx: Ctx, args: Args) =>
		handler(ctx, args);

const definitions = ConvexFunctionDefinitions.buildForGroup<
	(typeof import("../../trial.spec"))["default"]
>(tableNames, groupLayer);

/**
 * Registration tree consumed by the generated Convex entry point. Implement
 * handlers with `FunctionImpl.make` from `confect/_generated/server`. To invoke
 * a function, pass a leaf from `confect/_generated/refs` to a client or runner
 * rather than importing this tree.
 *
 * @internal
 */
export default {
	["getUsage"]: RegisteredConvexFunction.register({
		...definitions["getUsage"],
		handler: forward(definitions["getUsage"].handler),
	}),
	["releaseMessage"]: RegisteredConvexFunction.register({
		...definitions["releaseMessage"],
		handler: forward(definitions["releaseMessage"].handler),
	}),
	["reserveMessage"]: RegisteredConvexFunction.register({
		...definitions["reserveMessage"],
		handler: forward(definitions["reserveMessage"].handler),
	}),
} as RegisteredFunctions.FromGroupSpec<
	(typeof import("../../trial.spec"))["default"]
>;
