import { Store } from "@tanstack/store";

/** data-folder-target value marking the main chats list (no folder). */
export const UNFILED_TARGET = "__unfiled__";

/** data-folder-target value marking the pinned chats section. */
export const PINNED_TARGET = "__pinned__";

/** data-folder-target value marking the delete button by the Chats heading. */
export const DELETE_TARGET = "__delete__";

export type ChatDndState = {
	/** The chat row currently carried by a pointer drag, if any. */
	draggedChatId: string | null;
	/** The folder row the pointer is over, if any. */
	overFolderId: string | null;
};

export const chatDndStore = new Store<ChatDndState>({
	draggedChatId: null,
	overFolderId: null,
});

export const chatDndStoreActions = {
	setDraggedChatId: (chatId: string | null) => {
		chatDndStore.setState((prev) =>
			prev.draggedChatId === chatId ? prev : { ...prev, draggedChatId: chatId },
		);
	},
	setOverFolderId: (folderId: string | null) => {
		chatDndStore.setState((prev) =>
			prev.overFolderId === folderId
				? prev
				: { ...prev, overFolderId: folderId },
		);
	},
};
