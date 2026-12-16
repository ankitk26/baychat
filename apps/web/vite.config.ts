import path from "node:path";
import { fileURLToPath } from "node:url";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { lazyPlugins } from "vite-plus";

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
	server: {
		port: 3000,
	},
	plugins: lazyPlugins(() => [
		tailwindcss(),
		tanstackStart(),
		nitro(),
		viteReact(),
		babel({
			presets: [reactCompilerPreset()],
		}),
	]),
	resolve: {
		tsconfigPaths: true,
		alias: {
			// The nitro module runner does not apply tsconfig paths, so the
			// shared backend helpers need an explicit alias. Note: bare string
			// alias keys also match subpaths, so `@confect/_generated` must be
			// used instead of `@confect` to avoid shadowing the `@confect/core`
			// npm package.
			"@backend": path.resolve(here, "../../packages/backend/confect/lib"),
			"@confect/_generated": path.resolve(
				here,
				"../../packages/backend/confect/_generated",
			),
			"@convex/_generated": path.resolve(
				here,
				"../../packages/backend/convex/_generated",
			),
		},
	},
	ssr: {
		noExternal: ["@convex-dev/better-auth"],
	},
});
