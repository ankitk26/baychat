import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { DatabaseReader, Storage } from "./_generated/services";
import imageGenerationsTable from "./_generated/tables/imageGenerations";
import uploadedFilesTable from "./_generated/tables/uploadedFiles";
import filesSpec from "./files.spec";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";

const getStorageUrl = (
	storageId: (typeof imageGenerationsTable.Doc.Type)["storageId"],
) =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;
		const storage = yield* Storage;

		const image = yield* reader
			.table(imageGenerationsTable)
			.get("by_storage_id", storageId)
			.pipe(Effect.option);

		// Generated images are owned through the gallery table.
		if (image._tag === "Some" && image.value.userId === user._id) {
			return yield* storage
				.getUrl(storageId)
				.pipe(Effect.catchTag("BlobNotFoundError", () => Effect.succeed(null)));
		}

		const uploadedFile = yield* reader
			.table(uploadedFilesTable)
			.get("by_storage_id", storageId)
			.pipe(Effect.option);

		// Prompt attachments are owned through uploadedFiles.
		if (
			uploadedFile._tag === "None" ||
			uploadedFile.value.userId !== user._id
		) {
			return yield* Effect.die("Unauthorized access");
		}

		return yield* storage
			.getUrl(storageId)
			.pipe(Effect.catchTag("BlobNotFoundError", () => Effect.succeed(null)));
	}).pipe(Effect.map((url) => (url ? url.toString() : null)));

const getFileUrl = FunctionImpl.make(filesSpec, "getFileUrl", ({ storageId }) =>
	getStorageUrl(storageId).pipe(Effect.orDie),
);

const getImageUrl = FunctionImpl.make(
	filesSpec,
	"getImageUrl",
	({ storageId }) => getStorageUrl(storageId).pipe(Effect.orDie),
);

export default GroupImpl.make(filesSpec).pipe(
	Layer.provide(getFileUrl),
	Layer.provide(getImageUrl),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);
