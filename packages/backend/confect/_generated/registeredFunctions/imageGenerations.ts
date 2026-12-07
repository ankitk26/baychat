import {
	ConvexFunctionDefinitions,
	RegisteredConvexFunction,
	type RegisteredFunctions,
} from "@confect/server";
import groupLayer from "../../imageGenerations.impl";
import tableNames from "../tableNames";

const forward =
	<Ctx, Args, Returns>(handler: (ctx: Ctx, args: Args) => Promise<Returns>) =>
	(ctx: Ctx, args: Args) =>
		handler(ctx, args);

const definitions = ConvexFunctionDefinitions.buildForGroup<
	(typeof import("../../imageGenerations.spec"))["default"]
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
	["getAll"]: RegisteredConvexFunction.register({
		...definitions["getAll"],
		handler: forward(definitions["getAll"].handler),
	}),
	["create"]: RegisteredConvexFunction.register({
		...definitions["create"],
		handler: forward(definitions["create"].handler),
	}),
	["deleteImage"]: RegisteredConvexFunction.register({
		...definitions["deleteImage"],
		handler: forward(definitions["deleteImage"].handler),
	}),
} as RegisteredFunctions.FromGroupSpec<
	(typeof import("../../imageGenerations.spec"))["default"]
>;
