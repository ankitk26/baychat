import { GroupSpec as GroupSpec_, Spec } from "@confect/core";
import apiTokensSpec from "../apiTokens.spec";
import betterAuthSpec from "../betterAuth.spec";
import chatsSpec from "../chats.spec";
import filesSpec from "../files.spec";
import foldersSpec from "../folders.spec";
import imageGenerationsSpec from "../imageGenerations.spec";
import messagesSpec from "../messages.spec";
import migrationsSpec from "../migrations.spec";
import pinnedModelsSpec from "../pinnedModels.spec";
import providerApiKeysSpec from "../providerApiKeys.spec";
import savedMessagesSpec from "../savedMessages.spec";
import trialSpec from "../trial.spec";
import userSettingsSpec from "../userSettings.spec";

/**
 * Function contract for the application, assembled from its group specs. Use it
 * to inspect the complete function tree without loading handler implementations
 * or evaluating the functions' schema factories.
 *
 * @category models
 */
const spec: Spec.Spec<{
	readonly apiTokens: GroupSpec_.NamedAt<typeof apiTokensSpec, "apiTokens">;
	readonly betterAuth: GroupSpec_.NamedAt<typeof betterAuthSpec, "betterAuth">;
	readonly chats: GroupSpec_.NamedAt<typeof chatsSpec, "chats">;
	readonly files: GroupSpec_.NamedAt<typeof filesSpec, "files">;
	readonly folders: GroupSpec_.NamedAt<typeof foldersSpec, "folders">;
	readonly imageGenerations: GroupSpec_.NamedAt<
		typeof imageGenerationsSpec,
		"imageGenerations"
	>;
	readonly messages: GroupSpec_.NamedAt<typeof messagesSpec, "messages">;
	readonly migrations: GroupSpec_.NamedAt<typeof migrationsSpec, "migrations">;
	readonly pinnedModels: GroupSpec_.NamedAt<
		typeof pinnedModelsSpec,
		"pinnedModels"
	>;
	readonly providerApiKeys: GroupSpec_.NamedAt<
		typeof providerApiKeysSpec,
		"providerApiKeys"
	>;
	readonly savedMessages: GroupSpec_.NamedAt<
		typeof savedMessagesSpec,
		"savedMessages"
	>;
	readonly trial: GroupSpec_.NamedAt<typeof trialSpec, "trial">;
	readonly userSettings: GroupSpec_.NamedAt<
		typeof userSettingsSpec,
		"userSettings"
	>;
}> = Spec.fromGroups({
	["apiTokens"]: apiTokensSpec,
	["betterAuth"]: betterAuthSpec,
	["chats"]: chatsSpec,
	["files"]: filesSpec,
	["folders"]: foldersSpec,
	["imageGenerations"]: imageGenerationsSpec,
	["messages"]: messagesSpec,
	["migrations"]: migrationsSpec,
	["pinnedModels"]: pinnedModelsSpec,
	["providerApiKeys"]: providerApiKeysSpec,
	["savedMessages"]: savedMessagesSpec,
	["trial"]: trialSpec,
	["userSettings"]: userSettingsSpec,
}) as typeof spec;

export default spec;
