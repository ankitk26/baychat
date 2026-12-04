import {
	ConvexFunctionDefinitions,
	RegisteredConvexFunction,
	type RegisteredFunctions,
} from "@confect/server";
import groupLayer from "../../folders.impl";
import tableNames from "../tableNames";

const forward =
	<Ctx, Args, Returns>(handler: (ctx: Ctx, args: Args) => Promise<Returns>) =>
	(ctx: Ctx, args: Args) =>
		handler(ctx, args);

const definitions = ConvexFunctionDefinitions.buildForGroup<
	(typeof import("../../folders.spec"))["default"]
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
	["getFolders"]: RegisteredConvexFunction.register({
		...definitions["getFolders"],
		handler: forward(definitions["getFolders"].handler),
	}),
	["getFoldersWithChats"]: RegisteredConvexFunction.register({
		...definitions["getFoldersWithChats"],
		handler: forward(definitions["getFoldersWithChats"].handler),
	}),
	["createFolder"]: RegisteredConvexFunction.register({
		...definitions["createFolder"],
		handler: forward(definitions["createFolder"].handler),
	}),
	["deleteFolder"]: RegisteredConvexFunction.register({
		...definitions["deleteFolder"],
		handler: forward(definitions["deleteFolder"].handler),
	}),
	["renameFolder"]: RegisteredConvexFunction.register({
		...definitions["renameFolder"],
		handler: forward(definitions["renameFolder"].handler),
	}),
} as RegisteredFunctions.FromGroupSpec<
	(typeof import("../../folders.spec"))["default"]
>;
