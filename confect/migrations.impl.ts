import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { allModelProviders } from "~/constants/model-providers";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { DatabaseReader, DatabaseWriter } from "./_generated/services";
import userTokenUsageTable from "./_generated/tables/userTokenUsage";
import migrationsSpec from "./migrations.spec";

/**
 * Backfills provider keys for userTokenUsage rows created before provider was
 * stored separately from the model name.
 *
 * Run once with:
 *   pnpm exec convex run migrations:migrateTokenUsageProviders
 */
const migrateTokenUsageProviders = FunctionImpl.make(
	migrationsSpec,
	"migrateTokenUsageProviders",
	() =>
		Effect.gen(function* () {
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const providerByModelName = new Map<string, string>();

			for (const provider of allModelProviders) {
				for (const model of provider.models) {
					providerByModelName.set(model.name, provider.key);
				}
			}

			const rows = yield* reader
				.table(userTokenUsageTable)
				.index("by_creation_time")
				.collect();
			let migrated = 0;
			let skipped = 0;

			for (const row of rows) {
				// The field is present on newly-created rows. Keep this migration
				// idempotent so it is safe to retry.
				if (row.provider) {
					skipped++;
					continue;
				}

				const provider = providerByModelName.get(row.model);
				if (!provider) {
					skipped++;
					continue;
				}

				yield* writer.table(userTokenUsageTable).patch(row._id, { provider });
				migrated++;
			}

			return { migrated, skipped };
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(migrationsSpec).pipe(
	Layer.provide(migrateTokenUsageProviders),
	GroupImpl.finalize,
);
