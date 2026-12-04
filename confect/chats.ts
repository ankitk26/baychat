import { v } from "convex/values";
import { internal } from "../convex/_generated/api";
import { internalMutation } from "../convex/_generated/server";

// Batched internal cleanups for the chat deletion cascade. The old
// convex-helpers `Triggers` wrapper fired these after every chat deletion;
// the delete mutations now schedule them explicitly.
export const deleteSharedChatsByParentChat = internalMutation({
	args: {
		chatId: v.string(),
		cursor: v.union(v.string(), v.null()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const BATCH_SIZE = 500;
		const {
			page: chats,
			isDone,
			continueCursor,
		} = await ctx.db
			.query("sharedChats")
			.withIndex("by_parent_chat", (q) => q.eq("parentChatUuid", args.chatId))
			.paginate({ numItems: BATCH_SIZE, cursor: args.cursor ?? null });

		await Promise.all(chats.map((chat) => ctx.db.delete(chat._id)));

		if (!isDone) {
			// Schedule next batch using the continueCursor
			await ctx.scheduler.runAfter(
				0,
				internal.chats.deleteSharedChatsByParentChat,
				{
					chatId: args.chatId,
					cursor: continueCursor,
				},
			);
		}
	},
});

export const deleteChatsByFolder = internalMutation({
	args: {
		userId: v.id("users"),
		folderId: v.id("folders"),
		cursor: v.union(v.string(), v.null()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const BATCH_SIZE = 500;
		const {
			page: chats,
			isDone,
			continueCursor,
		} = await ctx.db
			.query("chats")
			.withIndex("by_folder_and_user", (q) =>
				q.eq("userId", args.userId).eq("folderId", args.folderId),
			)
			.paginate({ numItems: BATCH_SIZE, cursor: args.cursor ?? null });

		await Promise.all(chats.map((chat) => ctx.db.delete(chat._id)));

		// Chats deleted here used to fire the chat-deletion trigger; schedule
		// the same cascade for each removed chat.
		await Promise.all(
			chats.map(async (chat) => {
				await ctx.scheduler.runAfter(
					0,
					internal.messages.deleteMessagesByChat,
					{ chatId: chat.uuid, cursor: null },
				);
				await ctx.scheduler.runAfter(
					0,
					internal.chats.deleteSharedChatsByParentChat,
					{ chatId: chat.uuid, cursor: null },
				);
				await ctx.scheduler.runAfter(
					0,
					internal.savedMessages.deleteSavedByChatInternal,
					{ chatId: chat.uuid, cursor: null },
				);
			}),
		);

		if (!isDone) {
			// Schedule next batch
			await ctx.scheduler.runAfter(0, internal.chats.deleteChatsByFolder, {
				userId: args.userId,
				folderId: args.folderId,
				cursor: continueCursor,
			});
		}
	},
});
