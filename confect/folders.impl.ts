import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { defaultSelectedModel } from "~/constants/model-providers";
import refs from "./_generated/refs";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import {
	DatabaseReader,
	DatabaseWriter,
	Scheduler,
} from "./_generated/services";
import chatsTable from "./_generated/tables/chats";
import foldersTable from "./_generated/tables/folders";
import { withParents } from "./chats.impl";
import foldersSpec from "./folders.spec";
import RequireUserImpl from "./middleware/RequireUser.impl";
import { CurrentUser } from "./middleware/RequireUser.spec";

const getFolders = FunctionImpl.make(foldersSpec, "getFolders", () =>
	Effect.gen(function* () {
		const { user } = yield* CurrentUser;
		const reader = yield* DatabaseReader;

		const folders = yield* reader
			.table(foldersTable)
			.index("by_user", (q) => q.eq("userId", user._id), "desc")
			.collect();

		return folders.map((folder) => ({
			_id: folder._id,
			title: folder.title,
		}));
	}).pipe(Effect.orDie),
);

const getFoldersWithChats = FunctionImpl.make(
	foldersSpec,
	"getFoldersWithChats",
	() =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;

			const folders = yield* reader
				.table(foldersTable)
				.index("by_user", (q) => q.eq("userId", user._id), "desc")
				.collect();

			// One scan for all of the user's chats, grouped in memory — replaces
			// the old per-folder query (N+1).
			const allChats = yield* reader
				.table(chatsTable)
				.index("by_user", (q) => q.eq("userId", user._id))
				.collect();

			const chatsByFolder = new Map<string, (typeof chatsTable.Doc.Type)[]>();
			for (const chat of allChats) {
				if (!chat.folderId) continue;
				const bucket = chatsByFolder.get(chat.folderId) ?? [];
				bucket.push(chat);
				chatsByFolder.set(chat.folderId, bucket);
			}

			const parentedChats = yield* withParents(allChats);
			// SAFETY: chat ids are string-shaped at runtime; the map key widens
			// them only for lookup.
			const parentedByChatId = new Map(
				parentedChats.map((chat) => [chat._id as string, chat]),
			);

			return folders.map((folder) => ({
				_id: folder._id,
				title: folder.title,
				chats: (chatsByFolder.get(folder._id) ?? []).flatMap((chat) => {
					// SAFETY: same id widening as the map above.
					const parented = parentedByChatId.get(chat._id as string);
					return parented ? [parented] : [];
				}),
			}));
		}).pipe(Effect.orDie),
);

const createFolder = FunctionImpl.make(
	foldersSpec,
	"createFolder",
	({ title }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const writer = yield* DatabaseWriter;

			// SAFETY: the default model fields are app constants, always strings.
			const defaultModel = {
				id: defaultSelectedModel.modelId,
				name: defaultSelectedModel.name,
			};

			yield* writer.table(foldersTable).insert({
				defaultModel,
				title,
				userId: user._id,
			});
			return null;
		}).pipe(Effect.orDie),
);

const deleteFolder = FunctionImpl.make(
	foldersSpec,
	"deleteFolder",
	({ folderId, deleteChatsFlag }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;
			const scheduler = yield* Scheduler;

			const folder = yield* reader.table(foldersTable).get(folderId);
			if (folder.userId !== user._id) {
				return yield* Effect.die("Unauthorized request");
			}

			if (deleteChatsFlag) {
				// The batched internal cleanup handles the chat deletion cascade.
				yield* scheduler.runAfter(
					Duration.zero,
					refs.internal.chats.deleteChatsByFolder,
					{ userId: user._id, folderId, cursor: null },
				);
			} else {
				// Update all chats in the folder to remove folderId
				const chats = yield* reader
					.table(chatsTable)
					.index("by_folder_and_user", (q) =>
						q.eq("userId", user._id).eq("folderId", folderId),
					)
					.collect();

				for (const chat of chats) {
					yield* writer.table(chatsTable).patch(chat._id, {
						folderId: undefined,
					});
				}
			}

			yield* writer.table(foldersTable).delete(folderId);
			return null;
		}).pipe(Effect.orDie),
);

const renameFolder = FunctionImpl.make(
	foldersSpec,
	"renameFolder",
	({ folder }) =>
		Effect.gen(function* () {
			const { user } = yield* CurrentUser;
			const reader = yield* DatabaseReader;
			const writer = yield* DatabaseWriter;

			const existing = yield* reader.table(foldersTable).get(folder.id);
			if (existing.userId !== user._id) {
				return yield* Effect.die("Unauthorized request");
			}
			yield* writer.table(foldersTable).patch(folder.id, {
				title: folder.title,
			});
			return null;
		}).pipe(Effect.orDie),
);

export default GroupImpl.make(foldersSpec).pipe(
	Layer.provide(getFolders),
	Layer.provide(getFoldersWithChats),
	Layer.provide(createFolder),
	Layer.provide(deleteFolder),
	Layer.provide(renameFolder),
	Layer.provide(RequireUserImpl),
	GroupImpl.finalize,
);
