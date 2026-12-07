import * as Effect from "effect/Effect";
import { MiddlewareImpl } from "../_generated/server";
import { Auth, DatabaseReader } from "../_generated/services";
import usersTable from "../_generated/tables/users";
import RequireUser, { CurrentUser, NotSignedIn } from "./RequireUser.spec";

export default MiddlewareImpl.make(RequireUser, (effect) =>
	Effect.gen(function* () {
		const auth = yield* Auth;
		const reader = yield* DatabaseReader;

		const identity = yield* auth.getUserIdentity.pipe(
			// Convex unauthenticated calls surface as a typed Auth failure; the
			// missing user row is treated the same way.
			Effect.catchTag("NoUserIdentityFoundError", () =>
				Effect.fail(new NotSignedIn()),
			),
		);

		const user = yield* reader
			.table(usersTable)
			.get("by_auth", identity.subject)
			.pipe(
				Effect.catchTag("GetByIndexFailure", () =>
					Effect.fail(new NotSignedIn()),
				),
				// A decode failure on the user row is as good as not signed in.
				Effect.catchTag("DocumentDecodeError", () =>
					Effect.fail(new NotSignedIn()),
				),
			);

		return yield* Effect.provideService(effect, CurrentUser, { user });
	}),
);
