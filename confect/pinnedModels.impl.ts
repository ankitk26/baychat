import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { DatabaseReader, DatabaseWriter } from "./_generated/services";
import pinnedModelsTable from "./_generated/tables/pinnedModels";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";
import pinnedModelsSpec from "./pinnedModels.spec";

const getPinnedModelIds = FunctionImpl.make(
	pinnedModelsSpec,
	"getPinnedModelIds",
	() =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const pinnedModels = yield* reader
				.table(pinnedModelsTable)
				.index("by_user", (q) => q.eq("userId", user._id))
				.collect();

			return pinnedModels.map((pinnedModel) => pinnedModel.modelId);
		}).pipe(Effect.orDie),
);

const togglePinnedModel = FunctionImpl.make(
	pinnedModelsSpec,
	"togglePinnedModel",
	({ modelId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const existing = yield* reader
				.table(pinnedModelsTable)
				.get("by_user_and_model", user._id, modelId)
				.pipe(Effect.option);

			if (existing._tag === "Some") {
				yield* writer.table(pinnedModelsTable).delete(existing.value._id);
				return false;
			}

			yield* writer.table(pinnedModelsTable).insert({
				userId: user._id,
				modelId,
			});
			return true;
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(pinnedModelsSpec).pipe(
	Layer.provide(getPinnedModelIds),
	Layer.provide(togglePinnedModel),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);
