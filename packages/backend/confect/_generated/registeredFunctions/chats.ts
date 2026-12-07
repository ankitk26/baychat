import {
	ConvexFunctionDefinitions,
	RegisteredConvexFunction,
	type RegisteredFunctions,
} from "@confect/server";
import groupLayer from "../../chats.impl";
import tableNames from "../tableNames";

const forward =
	<Ctx, Args, Returns>(handler: (ctx: Ctx, args: Args) => Promise<Returns>) =>
	(ctx: Ctx, args: Args) =>
		handler(ctx, args);

const definitions = ConvexFunctionDefinitions.buildForGroup<
	(typeof import("../../chats.spec"))["default"]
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
	["getChats"]: RegisteredConvexFunction.register({
		...definitions["getChats"],
		handler: forward(definitions["getChats"].handler),
	}),
	["getUnpinnedChats"]: RegisteredConvexFunction.register({
		...definitions["getUnpinnedChats"],
		handler: forward(definitions["getUnpinnedChats"].handler),
	}),
	["getPinnedChats"]: RegisteredConvexFunction.register({
		...definitions["getPinnedChats"],
		handler: forward(definitions["getPinnedChats"].handler),
	}),
	["getArchivedChats"]: RegisteredConvexFunction.register({
		...definitions["getArchivedChats"],
		handler: forward(definitions["getArchivedChats"].handler),
	}),
	["getChat"]: RegisteredConvexFunction.register({
		...definitions["getChat"],
		handler: forward(definitions["getChat"].handler),
	}),
	["createChat"]: RegisteredConvexFunction.register({
		...definitions["createChat"],
		handler: forward(definitions["createChat"].handler),
	}),
	["updateChatTitle"]: RegisteredConvexFunction.register({
		...definitions["updateChatTitle"],
		handler: forward(definitions["updateChatTitle"].handler),
	}),
	["toggleChatPin"]: RegisteredConvexFunction.register({
		...definitions["toggleChatPin"],
		handler: forward(definitions["toggleChatPin"].handler),
	}),
	["toggleChatArchive"]: RegisteredConvexFunction.register({
		...definitions["toggleChatArchive"],
		handler: forward(definitions["toggleChatArchive"].handler),
	}),
	["archiveAll"]: RegisteredConvexFunction.register({
		...definitions["archiveAll"],
		handler: forward(definitions["archiveAll"].handler),
	}),
	["unarchiveAll"]: RegisteredConvexFunction.register({
		...definitions["unarchiveAll"],
		handler: forward(definitions["unarchiveAll"].handler),
	}),
	["deleteChat"]: RegisteredConvexFunction.register({
		...definitions["deleteChat"],
		handler: forward(definitions["deleteChat"].handler),
	}),
	["deleteAll"]: RegisteredConvexFunction.register({
		...definitions["deleteAll"],
		handler: forward(definitions["deleteAll"].handler),
	}),
	["updateChatFolder"]: RegisteredConvexFunction.register({
		...definitions["updateChatFolder"],
		handler: forward(definitions["updateChatFolder"].handler),
	}),
	["createSharedChat"]: RegisteredConvexFunction.register({
		...definitions["createSharedChat"],
		handler: forward(definitions["createSharedChat"].handler),
	}),
	["getSharedChatStatus"]: RegisteredConvexFunction.register({
		...definitions["getSharedChatStatus"],
		handler: forward(definitions["getSharedChatStatus"].handler),
	}),
	["syncSharedChat"]: RegisteredConvexFunction.register({
		...definitions["syncSharedChat"],
		handler: forward(definitions["syncSharedChat"].handler),
	}),
	["branchOffChat"]: RegisteredConvexFunction.register({
		...definitions["branchOffChat"],
		handler: forward(definitions["branchOffChat"].handler),
	}),
	["deleteSharedChatsByParentChat"]:
		definitions["deleteSharedChatsByParentChat"].handler,
	["deleteChatsByFolder"]: definitions["deleteChatsByFolder"].handler,
} as RegisteredFunctions.FromGroupSpec<
	(typeof import("../../chats.spec"))["default"]
>;
