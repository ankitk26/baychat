import { getAuthConfigProvider } from "@convex-dev/better-auth/auth-config";
import type { AuthConfig } from "convex/server";

// Confect's auth entry point; passed through to Convex as auth.config.ts.
export default {
	providers: [getAuthConfigProvider()],
} satisfies AuthConfig;
