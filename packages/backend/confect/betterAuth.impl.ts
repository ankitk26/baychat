import * as Layer from "effect/Layer";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import { getCurrentUser, onDelete, onCreate, onUpdate } from "./betterAuth";
import betterAuthSpec from "./betterAuth.spec";

export default GroupImpl.make(betterAuthSpec).pipe(
	Layer.provide(
		FunctionImpl.make(betterAuthSpec, "getCurrentUser", getCurrentUser),
	),
	Layer.provide(FunctionImpl.make(betterAuthSpec, "onCreate", onCreate)),
	Layer.provide(FunctionImpl.make(betterAuthSpec, "onUpdate", onUpdate)),
	Layer.provide(FunctionImpl.make(betterAuthSpec, "onDelete", onDelete)),
	GroupImpl.finalize,
);
