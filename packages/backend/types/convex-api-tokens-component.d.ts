// convex-api-tokens 0.3.2 ships a broken `exports` map: the
// `./_generated/component.js` subpath points at a `component.d.ts` that does
// not exist in the tarball. Provide the minimal shape the backend needs so
// `confect/_generated/components.ts` type-checks.
declare module "convex-api-tokens/_generated/component.js" {
	// eslint-disable-next-line anti-slop/no-unsafe-dictionary-type
	export type ComponentApi<Name extends string> = {
		public: {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			create: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			validate: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			touch: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			refresh: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			invalidate: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			invalidateById: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			invalidateAll: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			list: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			cleanup: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			storeValue: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			getValue: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			storeEncryptedKey: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			getEncryptedKey: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			deleteEncryptedKey: any;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			listEncryptedKeys: any;
		} & Record<string, unknown>;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		[key: string]: any;
	} & { readonly __componentName: Name };
}
