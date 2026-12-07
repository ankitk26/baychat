import { FunctionSpec, GroupSpec } from "@confect/core";
import * as Schema from "effect/Schema";
import { Id } from "./_generated/id";
import RequireUser from "./middleware/RequireUser.spec";

export const FolderSummary = Schema.Struct({
	_id: Id("folders"),
	title: Schema.String,
});

export const FolderWithChats = Schema.Struct({
	_id: Id("folders"),
	title: Schema.String,
	chats: Schema.Array(
		Schema.Struct({
			_id: Id("chats"),
			_creationTime: Schema.Number,
			uuid: Schema.String,
			title: Schema.String,
			isBranched: Schema.Boolean,
			folderId: Schema.optional(Id("folders")),
			isPinned: Schema.Boolean,
			parentChat: Schema.NullOr(
				Schema.Struct({
					id: Schema.optional(Schema.String),
					uuid: Schema.optional(Schema.String),
					title: Schema.optional(Schema.String),
				}),
			),
		}),
	),
});

export default GroupSpec.make()
	.middleware(RequireUser)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getFolders",
			returns: () => Schema.Array(FolderSummary),
		}),
	)
	.addFunction(
		FunctionSpec.publicQuery({
			name: "getFoldersWithChats",
			returns: () => Schema.Array(FolderWithChats),
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "createFolder",
			args: () => ({
				title: Schema.String,
				defaultModel: Schema.optional(
					Schema.Struct({ id: Schema.String, name: Schema.String }),
				),
			}),
			returns: () => Schema.Null,
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "deleteFolder",
			args: () => ({
				folderId: Id("folders"),
				deleteChatsFlag: Schema.Boolean,
			}),
			returns: () => Schema.Null,
		}),
	)
	.addFunction(
		FunctionSpec.publicMutation({
			name: "renameFolder",
			args: () => ({
				folder: Schema.Struct({
					id: Id("folders"),
					title: Schema.String,
				}),
			}),
			returns: () => Schema.Null,
		}),
	);
