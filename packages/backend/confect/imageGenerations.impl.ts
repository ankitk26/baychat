import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { DatabaseReader, DatabaseWriter, Storage } from "./_generated/services";
import imageGenerationsTable from "./_generated/tables/imageGenerations";
import imageGenerationsSpec from "./imageGenerations.spec";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";

const getAll = FunctionImpl.make(imageGenerationsSpec, "getAll", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		return yield* (
			reader
				.table(imageGenerationsTable)
				// _creationTime is the index tiebreak, so "desc" reads newest first.
				.index("by_user", (q) => q.eq("userId", user._id), "desc")
				.collect()
		);
	}).pipe(Effect.orDie),
);

const create = FunctionImpl.make(imageGenerationsSpec, "create", (args) =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const writer = yield* DatabaseWriter;
		const storage = yield* Storage;

		// Allow callers to omit the URL and derive it from storage after upload.
		const generatedImageUrl =
			args.generatedImageUrl ??
			(yield* storage
				.getUrl(args.storageId)
				.pipe(
					Effect.catchTag("BlobNotFoundError", () => Effect.succeed(null)),
				))?.toString();

		if (!generatedImageUrl) {
			return yield* Effect.die("Could not generate image URL");
		}

		yield* writer.table(imageGenerationsTable).insert({
			userId: user._id,
			storageId: args.storageId,
			generatedImageUrl,
		});

		return generatedImageUrl;
	}).pipe(Effect.orDie),
);

const deleteImage = FunctionImpl.make(
	imageGenerationsSpec,
	"deleteImage",
	({ storageId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;
			const storage = yield* Storage;

			const image = yield* reader
				.table(imageGenerationsTable)
				.get("by_storage_id", storageId)
				.pipe(Effect.option);

			if (image._tag === "None") {
				return yield* Effect.die("invalid image");
			}

			if (image.value.userId !== user._id) {
				return yield* Effect.die("invalid request");
			}

			yield* writer.table(imageGenerationsTable).delete(image.value._id);
			yield* storage.delete(storageId);
			return null;
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(imageGenerationsSpec).pipe(
	Layer.provide(getAll),
	Layer.provide(create),
	Layer.provide(deleteImage),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);
