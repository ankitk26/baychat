import { createClient } from "@convex-dev/better-auth";
import type { AuthFunctions, GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth/minimal";
import { anyApi } from "convex/server";
import type { DataModel } from "../convex/_generated/dataModel";
import { query } from "../convex/_generated/server";
import { components } from "./_generated/components";
import authConfig from "./auth";

const siteUrl = process.env.SITE_URL!;

// The component invokes these app-side internal mutations (registered by
// `triggersApi()` below) to sync its user documents into the app's users
// table.
// SAFETY: anyApi builds the same "betterAuth/onCreate" style function
// references the generated api would; the component invokes these app-side
// internal mutations registered by triggersApi() below.
const authFunctions: AuthFunctions = {
	onCreate: anyApi.betterAuth.onCreate,
	onUpdate: anyApi.betterAuth.onUpdate,
	onDelete: anyApi.betterAuth.onDelete,
};

export const authComponent = createClient<DataModel>(components.betterAuth, {
	authFunctions,
	triggers: {
		user: {
			onCreate: async (ctx, doc) => {
				await ctx.db.insert("users", {
					email: doc.email,
					authId: doc._id,
					updatedAtTime: Date.now(),
				});
			},
			onUpdate: async (ctx, newDoc) => {
				if (!newDoc) {
					return;
				}
				const user = await ctx.db
					.query("users")
					.withIndex("by_auth", (q) => q.eq("authId", newDoc._id))
					.first();

				if (!user) {
					return;
				}

				await ctx.db.patch(user._id, {
					email: newDoc.email,
					updatedAtTime: Date.now(),
				});
			},
		},
	},
});

export const createAuth = (ctx: GenericCtx<DataModel>) => {
	return betterAuth({
		baseURL: siteUrl,
		database: authComponent.adapter(ctx),
		socialProviders: {
			// SAFETY: these env vars are set on the Convex deployment; betterAuth
			// requires string values even though Convex types env as string|undefined.
			github: {
				clientId: process.env.GITHUB_CLIENT_ID as string,
				clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
			},
			// SAFETY: these env vars are set on the Convex deployment; betterAuth
			// requires string values even though Convex types env as string|undefined.
			google: {
				clientId: process.env.GOOGLE_CLIENT_ID as string,
				clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
			},
		},
		plugins: [
			// The Convex plugin is required for Convex compatibility
			convex({ authConfig }),
		],
	});
};

// Returns the signed-in better-auth user document, or null.
export const getCurrentUser = query({
	args: {},
	handler: async (ctx) => await authComponent.getAuthUser(ctx),
});

export const { onCreate, onUpdate, onDelete } = authComponent.triggersApi();
