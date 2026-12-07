import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { DatabaseReader, DatabaseWriter } from "./_generated/services";
import usersTable from "./_generated/tables/users";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";
import userSettingsSpec from "./userSettings.spec";

const getUseOpenRouter = FunctionImpl.make(
	userSettingsSpec,
	"getUseOpenRouter",
	() =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const doc = yield* reader
				.table(usersTable)
				.get(user._id)
				.pipe(Effect.option);

			if (doc._tag === "None") {
				return null;
			}
			return doc.value.useOpenRouter ?? null;
		}).pipe(Effect.orDie),
);

const setUseOpenRouter = FunctionImpl.make(
	userSettingsSpec,
	"setUseOpenRouter",
	({ value }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const writer = yield* DatabaseWriter;

			yield* writer.table(usersTable).patch(user._id, { useOpenRouter: value });
			return null;
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(userSettingsSpec).pipe(
	Layer.provide(getUseOpenRouter),
	Layer.provide(setUseOpenRouter),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);
