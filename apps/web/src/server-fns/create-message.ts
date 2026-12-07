import { createServerFn } from "@tanstack/react-start";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { fetchAuthMutation } from "~/lib/auth-server";
import { api, toConvexRef } from "~/lib/confect-api";
import { getAuthUser } from "./get-auth";

const createMessageArgs = Schema.Struct({
	chatId: Schema.String,
	parts: Schema.String,
	metadata: Schema.optional(Schema.String),
	messageId: Schema.String,
});

export const createMessageServerFn = createServerFn({ method: "POST" })
	.validator(Schema.toStandardSchemaV1(createMessageArgs))
	.handler(({ data }) =>
		Effect.runPromise(
			Effect.gen(function* () {
				const authData = yield* Effect.promise(() => getAuthUser());
				if (!authData) {
					return yield* Effect.die("Invalid request");
				}

				yield* Effect.tryPromise(() =>
					fetchAuthMutation(toConvexRef(api.messages.createMessage), {
						messageBody: {
							chatId: data.chatId,
							parts: data.parts,
							role: "assistant" as const,
							metadata: data.metadata ?? "",
							sourceMessageId: data.messageId,
						},
					}),
				);
			}),
		),
	);
