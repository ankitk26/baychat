// convex-api-tokens predates Convex's ComponentApi type convention, so the
// generated component registry's type import has no backing declaration.
declare module "convex-api-tokens/_generated/component.js" {
	// SAFETY: the runtime component api is a plain function-reference map and
	// the ApiTokens client accepts it untyped.
	export type ComponentApi<Name extends string> = any;
}
