import { DatabaseSchema as DatabaseSchema_ } from "@confect/server";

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
 * Registry of all application table handles. Import its type when a service or
 * helper needs the full database model.
 *
 * **Gotchas**
 *
 * A value import loads every table module. In handlers, import individual handles
 * from `_generated/tables` instead.
 *
 * @category schemas
 */
const databaseSchema: DatabaseSchema_.DatabaseSchema<{
  readonly chats: typeof chatsTable;
  readonly folders: typeof foldersTable;
  readonly imageGenerations: typeof imageGenerationsTable;
  readonly messages: typeof messagesTable;
  readonly pinnedModels: typeof pinnedModelsTable;
  readonly providerApiKeyHints: typeof providerApiKeyHintsTable;
  readonly savedMessages: typeof savedMessagesTable;
  readonly sharedChats: typeof sharedChatsTable;
  readonly trialUsage: typeof trialUsageTable;
  readonly uploadedFiles: typeof uploadedFilesTable;
  readonly userTokenUsage: typeof userTokenUsageTable;
  readonly users: typeof usersTable;
}> = DatabaseSchema_.make({
  chats: chatsTable,
  folders: foldersTable,
  imageGenerations: imageGenerationsTable,
  messages: messagesTable,
  pinnedModels: pinnedModelsTable,
  providerApiKeyHints: providerApiKeyHintsTable,
  savedMessages: savedMessagesTable,
  sharedChats: sharedChatsTable,
  trialUsage: trialUsageTable,
  uploadedFiles: uploadedFilesTable,
  userTokenUsage: userTokenUsageTable,
  users: usersTable,
});

export default databaseSchema;
