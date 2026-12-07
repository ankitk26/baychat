import { Id } from "@convex/_generated/dataModel";
import { createServerFn } from "@tanstack/react-start";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { fetchAuthQuery } from "~/lib/auth-server";
import { api, toConvexRef } from "~/lib/confect-api";
import { getAuthUser } from "./get-auth";

const getFileUrlArgs = Schema.Struct({ storageId: Schema.String });

export const getFileUrl = createServerFn({ method: "GET" })
	.validator(Schema.toStandardSchemaV1(getFileUrlArgs))
	.handler(({ data }) =>
		Effect.runPromise(
			Effect.gen(function* () {
				const authData = yield* Effect.promise(() => getAuthUser());
				if (!authData) {
					return yield* Effect.die("Invalid request");
				}

				return yield* Effect.tryPromise(() =>
					fetchAuthQuery(toConvexRef(api.files.getFileUrl), {
						// SAFETY: file rows are created with a storageId produced by
						// the _storage component, so it is always a valid storage id.
						storageId: data.storageId as Id<"_storage">,
					}),
				);
			}),
		),
	);
