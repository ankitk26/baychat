import {
	ConvexFunctionDefinitions,
	RegisteredConvexFunction,
	type RegisteredFunctions,
} from "@confect/server";
import groupLayer from "../../messages.impl";
import tableNames from "../tableNames";

const forward =
	<Ctx, Args, Returns>(handler: (ctx: Ctx, args: Args) => Promise<Returns>) =>
	(ctx: Ctx, args: Args) =>
		handler(ctx, args);

const definitions = ConvexFunctionDefinitions.buildForGroup<
	(typeof import("../../messages.spec"))["default"]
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
	["getMessages"]: RegisteredConvexFunction.register({
		...definitions["getMessages"],
		handler: forward(definitions["getMessages"].handler),
	}),
	["getSharedChatMessages"]: RegisteredConvexFunction.register({
		...definitions["getSharedChatMessages"],
		handler: forward(definitions["getSharedChatMessages"].handler),
	}),
	["createMessage"]: RegisteredConvexFunction.register({
		...definitions["createMessage"],
		handler: forward(definitions["createMessage"].handler),
	}),
	["deleteMessagesByTimestamp"]: RegisteredConvexFunction.register({
		...definitions["deleteMessagesByTimestamp"],
		handler: forward(definitions["deleteMessagesByTimestamp"].handler),
	}),
	["tokensByModel"]: RegisteredConvexFunction.register({
		...definitions["tokensByModel"],
		handler: forward(definitions["tokensByModel"].handler),
	}),
	["generateUploadUrl"]: RegisteredConvexFunction.register({
		...definitions["generateUploadUrl"],
		handler: forward(definitions["generateUploadUrl"].handler),
	}),
	["deleteMessagesByChat"]: definitions["deleteMessagesByChat"].handler,
} as RegisteredFunctions.FromGroupSpec<
	(typeof import("../../messages.spec"))["default"]
>;
