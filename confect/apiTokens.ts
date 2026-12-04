import { ApiTokens } from "convex-api-tokens";
import { v } from "convex/values";
import { internalMutation, internalQuery } from "../convex/_generated/server";
import { components } from "./_generated/components";

export const apiTokens = new ApiTokens(components.apiTokens, {
	API_TOKENS_ENCRYPTION_KEY: process.env.API_TOKENS_ENCRYPTION_KEY,
});

// Plain internal wrappers around the component client so Confect handlers
// can reach it through the QueryRunner/MutationRunner services.
export const storeKey = internalMutation({
	args: {
		namespace: v.any(),
		keyName: v.string(),
		value: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await apiTokens.storeKey(ctx, args);
	},
});

export const getKey = internalQuery({
	args: {
		namespace: v.any(),
		keyName: v.string(),
	},
	returns: v.union(v.string(), v.null()),
	handler: async (ctx, args) => await apiTokens.getKey(ctx, args),
});

export const deleteEncrypted = internalMutation({
	args: {
		namespace: v.any(),
		keyName: v.string(),
	},
	returns: v.boolean(),
	handler: async (ctx, args) => await apiTokens.deleteEncrypted(ctx, args),
});

export const listEncryptedKeys = internalQuery({
	args: { namespace: v.any() },
	returns: v.array(
		v.object({
			keyName: v.string(),
			createdAt: v.number(),
			updatedAt: v.number(),
		}),
	),
	handler: async (ctx, args) => await apiTokens.listEncryptedKeys(ctx, args),
});
