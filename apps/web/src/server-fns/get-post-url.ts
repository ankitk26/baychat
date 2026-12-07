import { createServerFn } from "@tanstack/react-start";
import * as Effect from "effect/Effect";
import { fetchAuthMutation } from "~/lib/auth-server";
import { api, toConvexRef } from "~/lib/confect-api";
import { getAuthUser } from "./get-auth";

export const getPostUrl = createServerFn({ method: "POST" }).handler(() =>
	Effect.runPromise(
		Effect.gen(function* () {
			const authData = yield* Effect.promise(() => getAuthUser());
			if (!authData) {
				return yield* Effect.die("Invalid request");
			}

			return yield* Effect.tryPromise(() =>
				fetchAuthMutation(toConvexRef(api.messages.generateUploadUrl)),
			);
		}),
	),
);
