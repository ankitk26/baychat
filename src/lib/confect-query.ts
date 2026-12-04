import { Ref } from "@confect/core";
import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import type { UseSuspenseQueryOptions } from "@tanstack/react-query";
import type { FunctionReference } from "convex/server";
import { makeFunctionReference } from "convex/server";

// Typed adapters over the Convex React Query bindings for Confect refs.
// `useConfectMutation` is use-prefixed because it calls a hook internally;
// the React Compiler relies on the naming convention to keep hook order.
// The @convex-dev/react-query helpers infer data types from Convex's generated
// api, which Confect refs do not extend, so they return `unknown` there; these
// wrappers re-type them from the ref's schema-carried `~Args`/`~Returns`.

// Convex function references are plain name-tagged objects; derive them from
// the ref's wire name directly so the Convex bindings accept them typed.
const queryReferenceCache = new Map<string, FunctionReference<"query">>();

const queryReference = (ref: Ref.AnyQuery): FunctionReference<"query"> => {
	const cached = queryReferenceCache.get(ref.convexFunctionName);
	if (cached) {
		return cached;
	}
	const reference = makeFunctionReference<"query">(ref.convexFunctionName);
	queryReferenceCache.set(ref.convexFunctionName, reference);
	return reference;
};

const mutationReferenceCache = new Map<string, FunctionReference<"mutation">>();

const mutationReference = (
	ref: Ref.AnyMutation,
): FunctionReference<"mutation"> => {
	const cached = mutationReferenceCache.get(ref.convexFunctionName);
	if (cached) {
		return cached;
	}
	const reference = makeFunctionReference<"mutation">(ref.convexFunctionName);
	mutationReferenceCache.set(ref.convexFunctionName, reference);
	return reference;
};

type ConfectSuspenseQueryOptions<R extends Ref.AnyQuery> =
	UseSuspenseQueryOptions<
		Ref.Returns<R>,
		Error,
		Ref.Returns<R>,
		["convexQuery", R, Ref.Args<R>]
	>;

export function confectQuery<R extends Ref.AnyQuery>(
	ref: R,
	argsOrSkip?: Ref.Args<R> | "skip",
): ConfectSuspenseQueryOptions<R> {
	// SAFETY: the Convex bindings consume Confect refs at runtime — both carry
	// the same function-reference contract — and every schema in this app's
	// specs has Type identical to its Encoded representation, so args and
	// results pass through without extra codec handling.
	// oxlint-disable-next-line anti-slop/no-chained-type-assertions
	return convexQuery(
		queryReference(ref),
		// SAFETY: see the comment above; the passthrough preserves wire shape.
		...(argsOrSkip === undefined ? [] : [argsOrSkip]),
	) as unknown as ConfectSuspenseQueryOptions<R>;
}

type ConfectMutationFn<R extends Ref.AnyMutation> = (
	args: Ref.Args<R>,
) => Promise<Ref.Returns<R>>;

export function useConfectMutation<R extends Ref.AnyMutation>(
	ref: R,
): ConfectMutationFn<R> {
	// SAFETY: the Convex bindings consume Confect refs at runtime; both carry
	// the same function-reference contract.
	return useConvexMutation(mutationReference(ref)) as ConfectMutationFn<R>;
}
