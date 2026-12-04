import { v } from "convex/values";
import { internal } from "../convex/_generated/api";
import { internalMutation } from "../convex/_generated/server";

// Plain internal mutation: batched cleanup for the chat deletion cascade
// (the old convex-helpers trigger equivalent).
export const deleteMessagesByChat = internalMutation({
	args: {
		chatId: v.string(),
		cursor: v.union(v.string(), v.null()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const BATCH_SIZE = 500;
		const {
			page: messages,
			isDone,
			continueCursor,
		} = await ctx.db
			.query("messages")
			.withIndex("by_chat", (q) => q.eq("chatId", args.chatId))
			.paginate({ numItems: BATCH_SIZE, cursor: args.cursor ?? null });

		await Promise.all(messages.map((message) => ctx.db.delete(message._id)));

		if (!isDone) {
			// Schedule next batch using the continueCursor
			await ctx.scheduler.runAfter(0, internal.messages.deleteMessagesByChat, {
				chatId: args.chatId,
				cursor: continueCursor,
			});
		}
	},
});
