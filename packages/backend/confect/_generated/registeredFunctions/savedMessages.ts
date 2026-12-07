import {
	ConvexFunctionDefinitions,
	RegisteredConvexFunction,
	type RegisteredFunctions,
} from "@confect/server";
import groupLayer from "../../savedMessages.impl";
import tableNames from "../tableNames";

const forward =
	<Ctx, Args, Returns>(handler: (ctx: Ctx, args: Args) => Promise<Returns>) =>
	(ctx: Ctx, args: Args) =>
		handler(ctx, args);

const definitions = ConvexFunctionDefinitions.buildForGroup<
	(typeof import("../../savedMessages.spec"))["default"]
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
	["getSavedChatSummaries"]: RegisteredConvexFunction.register({
		...definitions["getSavedChatSummaries"],
		handler: forward(definitions["getSavedChatSummaries"].handler),
	}),
	["getSavedMessagesByChat"]: RegisteredConvexFunction.register({
		...definitions["getSavedMessagesByChat"],
		handler: forward(definitions["getSavedMessagesByChat"].handler),
	}),
	["saveMessage"]: RegisteredConvexFunction.register({
		...definitions["saveMessage"],
		handler: forward(definitions["saveMessage"].handler),
	}),
	["getSavedMessageCount"]: RegisteredConvexFunction.register({
		...definitions["getSavedMessageCount"],
		handler: forward(definitions["getSavedMessageCount"].handler),
	}),
	["isMessageSaved"]: RegisteredConvexFunction.register({
		...definitions["isMessageSaved"],
		handler: forward(definitions["isMessageSaved"].handler),
	}),
	["unsaveMessage"]: RegisteredConvexFunction.register({
		...definitions["unsaveMessage"],
		handler: forward(definitions["unsaveMessage"].handler),
	}),
	["unsaveAllByChat"]: RegisteredConvexFunction.register({
		...definitions["unsaveAllByChat"],
		handler: forward(definitions["unsaveAllByChat"].handler),
	}),
	["retainSavedByChat"]: RegisteredConvexFunction.register({
		...definitions["retainSavedByChat"],
		handler: forward(definitions["retainSavedByChat"].handler),
	}),
	["deleteSavedByChatInternal"]:
		definitions["deleteSavedByChatInternal"].handler,
} as RegisteredFunctions.FromGroupSpec<
	(typeof import("../../savedMessages.spec"))["default"]
>;
