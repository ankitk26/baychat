import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { fetchAuthQuery } from "~/lib/auth-server";
import { api, toConvexRef } from "~/lib/confect-api";

export const getAuthUser = createServerFn({ method: "GET" }).handler(
	async () => {
		const request = getRequest();
		if (!request) {
			throw new Error("No request found");
		}
		try {
			const auth = await fetchAuthQuery(
				toConvexRef(api.betterAuth.getCurrentUser),
			);

			if (!auth) {
				return null;
			}
			return auth;
		} catch {
			// If unauthenticated, return null instead of throwing
			return null;
		}
	},
);
