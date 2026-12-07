import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import refs from "./_generated/refs";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import {
	DatabaseReader,
	DatabaseWriter,
	MutationRunner,
	QueryRunner,
} from "./_generated/services";
import providerApiKeyHintsTable from "./_generated/tables/providerApiKeyHints";
import usersTable from "./_generated/tables/users";
import { createMaskedHint } from "./lib/provider-api-key-utils";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";
import providerApiKeysSpec from "./providerApiKeys.spec";

const providers = [
	"gemini",
	"openai",
	"anthropic",
	"openrouter",
	"xai",
] as const;

const save = FunctionImpl.make(
	providerApiKeysSpec,
	"save",
	({ provider, value }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;
			const mutations = yield* MutationRunner;

			const trimmed = value.trim();
			if (!trimmed || trimmed.length > 4096) {
				return yield* Effect.die(
					"API key must contain between 1 and 4096 characters.",
				);
			}

			yield* mutations.runMutation(refs.internal.apiTokens.storeKey, {
				namespace: user._id,
				keyName: provider,
				value: trimmed,
			});

			const existingHint = yield* reader
				.table(providerApiKeyHintsTable)
				.get("by_user_and_provider", user._id, provider)
				.pipe(Effect.option);

			const maskedHint = createMaskedHint(provider, trimmed) ?? undefined;
			if (existingHint._tag === "Some") {
				yield* writer
					.table(providerApiKeyHintsTable)
					.patch(existingHint.value._id, {
						maskedHint,
						updatedAt: Date.now(),
					});
			} else {
				yield* writer.table(providerApiKeyHintsTable).insert({
					userId: user._id,
					provider,
					maskedHint,
					updatedAt: Date.now(),
				});
			}
			return null;
		}).pipe(Effect.orDie),
);

const remove = FunctionImpl.make(
	providerApiKeysSpec,
	"remove",
	({ provider }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;
			const mutations = yield* MutationRunner;

			const deleted = yield* mutations.runMutation(
				refs.internal.apiTokens.deleteEncrypted,
				{ namespace: user._id, keyName: provider },
			);
			const hint = yield* reader
				.table(providerApiKeyHintsTable)
				.get("by_user_and_provider", user._id, provider)
				.pipe(Effect.option);
			if (hint._tag === "Some") {
				yield* writer.table(providerApiKeyHintsTable).delete(hint.value._id);
			}
			return deleted;
		}).pipe(Effect.orDie),
);

const listConfigured = FunctionImpl.make(
	providerApiKeysSpec,
	"listConfigured",
	() =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const queries = yield* QueryRunner;

			const keys = yield* queries.runQuery(
				refs.internal.apiTokens.listEncryptedKeys,
				{ namespace: user._id },
			);
			const configured = new Set(keys.map((key) => key.keyName));
			const configuredProviders = providers.filter((provider) =>
				configured.has(provider),
			);
			return yield* Effect.all(
				configuredProviders.map((provider) =>
					Effect.gen(function* () {
						const value = yield* queries.runQuery(
							refs.internal.apiTokens.getKey,
							{
								namespace: user._id,
								keyName: provider,
							},
						);
						return {
							provider,
							maskedHint: value
								? (createMaskedHint(provider, value) ?? null)
								: null,
						};
					}),
				),
			);
		}).pipe(Effect.orDie),
);

const getForServer = FunctionImpl.make(
	providerApiKeysSpec,
	"getForServer",
	({ authId, provider }) =>
		Effect.gen(function* () {
			const reader = yield* DatabaseReader;
			const queries = yield* QueryRunner;

			const user = yield* reader
				.table(usersTable)
				.index("by_auth", (q) => q.eq("authId", authId))
				.first();
			if (user._tag === "None") {
				return null;
			}

			return yield* queries.runQuery(refs.internal.apiTokens.getKey, {
				namespace: user.value._id,
				keyName: provider,
			});
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(providerApiKeysSpec).pipe(
	Layer.provide(save),
	Layer.provide(remove),
	Layer.provide(listConfigured),
	Layer.provide(getForServer),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);
