/**
 * Names of the application's declared tables, excluding Convex system tables. Use
 * this list in test setup to supply table names without importing their schemas.
 *
 * @category constants
 */
export default [
	"chats",
	"folders",
	"imageGenerations",
	"messages",
	"pinnedModels",
	"providerApiKeyHints",
	"savedMessages",
	"sharedChats",
	"trialUsage",
	"uploadedFiles",
	"userTokenUsage",
	"users",
] as const;
