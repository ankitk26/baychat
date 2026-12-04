import { v } from "convex/values";
import { internal } from "../convex/_generated/api";
import { internalMutation } from "../convex/_generated/server";

// Plain internal mutation: batched cleanup used by the chat deletion cascade.
// Retained saves are skipped so they survive chat deletion.
export const deleteSavedByChatInternal = internalMutation({
	args: {
		chatId: v.string(),
		cursor: v.union(v.string(), v.null()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const BATCH_SIZE = 500;
		const {
			page: savedMessages,
			isDone,
			continueCursor,
		} = await ctx.db
			.query("savedMessages")
			.withIndex("by_chat", (q) => q.eq("chatId", args.chatId))
			.paginate({ numItems: BATCH_SIZE, cursor: args.cursor ?? null });

		await Promise.all(
			savedMessages
				.filter((doc) => !doc.retained)
				.map((doc) => ctx.db.delete(doc._id)),
		);

		if (!isDone) {
			await ctx.scheduler.runAfter(
				0,
				internal.savedMessages.deleteSavedByChatInternal,
				{
					chatId: args.chatId,
					cursor: continueCursor,
				},
			);
		}
	},
});
