import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { freeModelIds, trialModelIds } from "~/constants/model-providers";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { DatabaseReader, DatabaseWriter } from "./_generated/services";
import trialUsageTable from "./_generated/tables/trialUsage";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";
import trialSpec, { Reservation, TrialUsage } from "./trial.spec";

export const TRIAL_MESSAGE_LIMIT = 5;
const TRIAL_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

const getActiveUsage = (
	usage: typeof trialUsageTable.Doc.Type | null,
	now: number,
) => {
	if (!usage?.resetAt || usage.resetAt <= now) return null;
	return usage;
};

const getUsage = FunctionImpl.make(trialSpec, "getUsage", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		const now = Date.now();
		const usageDoc = yield* reader
			.table(trialUsageTable)
			.index("by_user", (q) => q.eq("userId", user._id), "desc")
			.first();
		const usage = getActiveUsage(
			usageDoc._tag === "Some" ? usageDoc.value : null,
			now,
		);

		return {
			used: usage?.messages ?? 0,
			limit: TRIAL_MESSAGE_LIMIT,
			remaining: Math.max(0, TRIAL_MESSAGE_LIMIT - (usage?.messages ?? 0)),
			resetAt: usage?.resetAt ?? null,
		} satisfies typeof TrialUsage.Type;
	}).pipe(Effect.orDie),
);

const releaseMessage = FunctionImpl.make(
	trialSpec,
	"releaseMessage",
	({ periodStartedAt }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const usageDoc = yield* reader
				.table(trialUsageTable)
				.index("by_user", (q) => q.eq("userId", user._id), "desc")
				.first();

			// Do not refund a failed request into a newer 30-day period.
			if (
				usageDoc._tag === "Some" &&
				usageDoc.value.periodStartedAt === periodStartedAt &&
				usageDoc.value.messages > 0
			) {
				yield* writer.table(trialUsageTable).patch(usageDoc.value._id, {
					messages: usageDoc.value.messages - 1,
				});
			}
			return null;
		}).pipe(Effect.orDie),
);

const reserveMessage = FunctionImpl.make(
	trialSpec,
	"reserveMessage",
	({ modelId }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			// SAFETY: trialModelIds is a readonly tuple while the runtime check
			// works on plain strings; the includes semantics are identical.
			if (!(trialModelIds as readonly string[]).includes(modelId)) {
				return yield* Effect.die(
					new Error(`Model ${modelId} is not available in the trial`),
				);
			}

			// Truly free models don't consume the trial message quota, so trial
			// users can use them regardless of how many paid messages remain.
			// SAFETY: freeModelIds widens from a tuple via flatMap; the cast
			// only narrows the includes receiver.
			if ((freeModelIds as readonly string[]).includes(modelId)) {
				return {
					remaining: Number.POSITIVE_INFINITY,
					periodStartedAt: undefined,
				} satisfies typeof Reservation.Type;
			}

			const now = Date.now();
			const usageDoc = yield* reader
				.table(trialUsageTable)
				.index("by_user", (q) => q.eq("userId", user._id), "desc")
				.first();
			const usage = usageDoc._tag === "Some" ? usageDoc.value : null;
			const activeUsage = getActiveUsage(usage, now);
			const used = activeUsage?.messages ?? 0;
			if (used >= TRIAL_MESSAGE_LIMIT && activeUsage) {
				// SAFETY: getActiveUsage only returns usage docs that passed the
				// resetAt guard, so resetAt is always a number here.
				const resetAt = activeUsage.resetAt as number;
				return yield* Effect.die(
					new Error(
						`You've used all 5 free messages. Your trial resets on ${new Date(resetAt).toISOString().slice(0, 10)}.`,
					),
				);
			}

			const periodStartedAt = activeUsage?.periodStartedAt ?? now;
			const resetAt = activeUsage?.resetAt ?? now + TRIAL_PERIOD_MS;
			if (usageDoc._tag === "Some") {
				yield* writer.table(trialUsageTable).patch(usageDoc.value._id, {
					month: new Date(periodStartedAt).toISOString(),
					messages: used + 1,
					periodStartedAt,
					resetAt,
				});
			} else {
				yield* writer.table(trialUsageTable).insert({
					userId: user._id,
					month: new Date(periodStartedAt).toISOString(),
					messages: 1,
					periodStartedAt,
					resetAt,
				});
			}

			return { remaining: TRIAL_MESSAGE_LIMIT - used - 1, periodStartedAt };
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(trialSpec).pipe(
	Layer.provide(getUsage),
	Layer.provide(releaseMessage),
	Layer.provide(reserveMessage),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);
