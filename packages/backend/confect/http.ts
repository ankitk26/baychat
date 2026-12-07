import * as ConfectHttpRouter from "@confect/server/HttpRouter";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiError from "effect/http-api/HttpApiError";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import refs from "./_generated/refs";
import { QueryRunner } from "./_generated/services";
import { authComponent, createAuth } from "./betterAuth";
import { ProviderName } from "./providerApiKeys.spec";

// Timing-safe comparison so response time does not leak the secret.
const isAuthorized = (provided: string, expected: string) => {
	let difference = provided.length ^ expected.length;
	const length = Math.max(provided.length, expected.length);
	for (let index = 0; index < length; index++) {
		difference |=
			(provided.charCodeAt(index) || 0) ^ (expected.charCodeAt(index) || 0);
	}
	return difference === 0;
};

const InternalApiGroup = HttpApiGroup.make("internal").add(
	HttpApiEndpoint.post("providerApiKey", "/internal/provider-api-key", {
		payload: Schema.Struct({
			authId: Schema.String,
			provider: ProviderName,
		}),
		success: Schema.Struct({
			apiKey: Schema.NullOr(Schema.String),
		}),
		error: HttpApiError.Unauthorized,
	}),
);

export const Api = HttpApi.make("Api").add(InternalApiGroup);

const InternalApiLive = HttpApiBuilder.group(Api, "internal", (handlers) =>
	handlers.handle("providerApiKey", ({ payload }) =>
		Effect.gen(function* () {
			const expectedSecret = yield* Config.String(
				"BAYCHAT_INTERNAL_API_SECRET",
			).pipe(Effect.option);

			const request = yield* HttpServerRequest.HttpServerRequest;
			const authorization = request.headers["authorization"] ?? "";
			const providedSecret = authorization.startsWith("Bearer ")
				? authorization.slice("Bearer ".length)
				: "";

			if (
				expectedSecret._tag === "None" ||
				!isAuthorized(providedSecret, expectedSecret.value)
			) {
				return yield* Effect.fail(new HttpApiError.Unauthorized());
			}

			const queries = yield* QueryRunner;
			const apiKey = yield* queries
				.runQuery(refs.internal.providerApiKeys.getForServer, {
					authId: payload.authId,
					provider: payload.provider,
				})
				.pipe(
					// Schema errors cannot happen here: the args are already decoded.
					Effect.catchTag("SchemaError", () =>
						Effect.fail(new HttpApiError.Unauthorized()),
					),
				);

			return { apiKey };
		}),
	),
);

// Schema-typed so route handlers can require Confect services.
import type schema from "./_generated/schema";

// SAFETY: Confect supplies the route services (QueryRunner etc.) per
// request; the opaque Requires marker on the HttpApi layer is a type-level
// artifact of HttpApiBuilder.layer.
// SAFETY: Confect supplies the route services (QueryRunner etc.) per
// request; the opaque Requires marker on the HttpApi layer is a type-level
// artifact of HttpApiBuilder.layer.
// oxlint-disable-next-line anti-slop/no-chained-type-assertions
const routes = HttpApiBuilder.layer(Api).pipe(
	Layer.provide(InternalApiLive),
) as unknown as ConfectHttpRouter.Routes<typeof schema>;

const router = ConfectHttpRouter.make(routes);

// better-auth owns /api/auth/*; native routes take precedence over the
// Effect catch-all.
authComponent.registerRoutes(router, createAuth);

export default router;
