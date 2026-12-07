/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as apiTokens from "../apiTokens.js";
import type * as betterAuth from "../betterAuth.js";
import type * as chats from "../chats.js";
import type * as files from "../files.js";
import type * as folders from "../folders.js";
import type * as http from "../http.js";
import type * as imageGenerations from "../imageGenerations.js";
import type * as messages from "../messages.js";
import type * as migrations from "../migrations.js";
import type * as pinnedModels from "../pinnedModels.js";
import type * as providerApiKeys from "../providerApiKeys.js";
import type * as savedMessages from "../savedMessages.js";
import type * as trial from "../trial.js";
import type * as userSettings from "../userSettings.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  apiTokens: typeof apiTokens;
  betterAuth: typeof betterAuth;
  chats: typeof chats;
  files: typeof files;
  folders: typeof folders;
  http: typeof http;
  imageGenerations: typeof imageGenerations;
  messages: typeof messages;
  migrations: typeof migrations;
  pinnedModels: typeof pinnedModels;
  providerApiKeys: typeof providerApiKeys;
  savedMessages: typeof savedMessages;
  trial: typeof trial;
  userSettings: typeof userSettings;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
  apiTokens: import("convex-api-tokens/_generated/component.js").ComponentApi<"apiTokens">;
};
