import { defineSchema as defineSchema_ } from "convex/server";
import { Table as Table_ } from "@confect/server";

import chatsTable from "./tables/chats";
import foldersTable from "./tables/folders";
import imageGenerationsTable from "./tables/imageGenerations";
import messagesTable from "./tables/messages";
import pinnedModelsTable from "./tables/pinnedModels";
import providerApiKeyHintsTable from "./tables/providerApiKeyHints";
import savedMessagesTable from "./tables/savedMessages";
import sharedChatsTable from "./tables/sharedChats";
import trialUsageTable from "./tables/trialUsage";
import uploadedFilesTable from "./tables/uploadedFiles";
import userTokenUsageTable from "./tables/userTokenUsage";
import usersTable from "./tables/users";

/**
 * Convex schema containing the validators and indexes for every application table.
 * Use it for deployment or pass it to the test backend.
 *
 * **Gotchas**
 *
 * Importing this module constructs every table's deployment definition. Import
 * individual handles from `_generated/tables` in function implementations.
 *
 * @category schemas
 */
export default defineSchema_({
  chats: Table_.tableDefinition(chatsTable),
  folders: Table_.tableDefinition(foldersTable),
  imageGenerations: Table_.tableDefinition(imageGenerationsTable),
  messages: Table_.tableDefinition(messagesTable),
  pinnedModels: Table_.tableDefinition(pinnedModelsTable),
  providerApiKeyHints: Table_.tableDefinition(providerApiKeyHintsTable),
  savedMessages: Table_.tableDefinition(savedMessagesTable),
  sharedChats: Table_.tableDefinition(sharedChatsTable),
  trialUsage: Table_.tableDefinition(trialUsageTable),
  uploadedFiles: Table_.tableDefinition(uploadedFilesTable),
  userTokenUsage: Table_.tableDefinition(userTokenUsageTable),
  users: Table_.tableDefinition(usersTable),
});
