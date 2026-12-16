// vp migrate: merged .oxlintrc.json (ce53e9c257cc7165fa6093ed0c1b25e2).
import { defineConfig } from "vite-plus";

export default defineConfig({
	fmt: {
		useTabs: true,
		printWidth: 80,
		tabWidth: 2,
		ignorePatterns: [
			"packages/backend/confect/_generated/**",
			"packages/backend/convex/_generated/**",
			"bun.lock",
			"apps/web/src/routeTree.gen.ts",
		],
		sortImports: {
			newlinesBetween: false,
		},
		sortTailwindcss: {
			stylesheet: "./apps/web/src/styles.css",
			functions: ["clsx", "cn"],
		},
	},
	lint: {
		plugins: ["typescript", "unicorn", "oxc"],
		categories: {
			correctness: "error",
		},
		ignorePatterns: [
			".agents/**",
			"tools/oxlint/anti-slop/**",
			"packages/backend/confect/_generated/**",
			"packages/backend/convex/**",
			"apps/web/src/routeTree.gen.ts",
		],
		jsPlugins: [
			{
				name: "anti-slop",
				specifier: "./tools/oxlint/anti-slop/index.ts",
			},
			{
				name: "vite-plus",
				specifier: "vite-plus/oxlint-plugin",
			},
		],
		rules: {
			"anti-slop/no-chained-type-assertions": "error",
			"anti-slop/no-conditional-empty-object-spread": "error",
			"anti-slop/no-known-value-widening": "error",
			"anti-slop/no-module-mocking": "error",
			"anti-slop/no-object-parameters": "error",
			"anti-slop/no-reflect-apply": "error",
			"anti-slop/no-reflect-get": "error",
			"anti-slop/no-runtime-typeof": [
				"error",
				{
					allowInTypeGuards: true,
				},
			],
			"anti-slop/no-shape-in-symbol-names": "error",
			"anti-slop/no-unknown-parameters": "error",
			"anti-slop/no-unknown-returns": "error",
			"anti-slop/no-unknown-type-aliases": "error",
			"anti-slop/no-unsafe-dictionary-type": "error",
			"anti-slop/no-widen-then-assert": "error",
			"anti-slop/require-safety-comment-for-type-assertion": "error",
			"vite-plus/prefer-vite-plus-imports": "error",
		},
		env: {
			builtin: true,
		},
		options: {
			typeAware: true,
			typeCheck: true,
		},
		overrides: [
			{
				// Shadcn-generated components; do not restructure their prop
				// types (duplicated intersection constituents are intentional).
				files: ["apps/web/src/components/ui/**"],
				rules: {
					"typescript/no-duplicate-type-constituents": "off",
				},
			},
		],
	},
});
