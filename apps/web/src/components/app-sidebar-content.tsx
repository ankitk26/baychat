import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {
	ChatDndProvider,
	type ChatDropTarget,
	type DraggableChat,
} from "~/components/chat-dnd-provider";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
import { chatActionStoreActions } from "~/stores/chat-actions-store";
import AddFolderDialog from "./add-folder-dialog";
import AppSidebarFolders from "./app-sidebar-folders";
import ChatRenameDialog from "./chat-rename-dialog";
import DeleteChatAlertDialog from "./delete-chat-alert-dialog";
import PinnedChats from "./pinned-chats";
import ShareChatDialog from "./share-chat-dialog";
import UnpinnedChats from "./unpinned-chats";

export default function AppSidebarContent() {
	const updateChatFolderMutation = useMutation({
		mutationFn: useConfectMutation(api.chats.updateChatFolder),
		onError: () => {
			toast.error("Could not move chat", {
				description: "Please try again later",
			});
		},
	});
	const setChatPinMutation = useMutation({
		mutationFn: useConfectMutation(api.chats.setChatPin),
		onSuccess: (
			_data,
			variables: { chat: { chatId: Id<"chats">; isPinned: boolean } },
		) => {
			toast.success(variables.chat.isPinned ? "Chat pinned" : "Chat unpinned");
		},
		onError: () => {
			toast.error("Could not pin chat", {
				description: "Please try again later",
			});
		},
	});

	return (
		<ChatDndProvider
			onDrop={(chat: DraggableChat, target: ChatDropTarget) => {
				switch (target.kind) {
					case "folder":
						updateChatFolderMutation.mutate({
							chatId: chat._id,
							// SAFETY: the drag row carried the folder id as a string.
							folderId: target.folderId as Id<"folders">,
						});
						break;
					case "unfiled":
						updateChatFolderMutation.mutate({
							chatId: chat._id,
							folderId: undefined,
						});
						// Moving a pinned chat out of the pinned section
						// needs an explicit unpin; updateChatFolder only
						// touches the folder.
						if (chat.isPinned) {
							setChatPinMutation.mutate({
								chat: {
									chatId: chat._id,
									isPinned: false,
								},
							});
						}
						break;
					case "pinned":
						setChatPinMutation.mutate({
							chat: {
								chatId: chat._id,
								isPinned: true,
							},
						});
						break;
					case "delete":
						// Dropping on the trash opens the same confirmation
						// dialog as the chat's own Delete menu item.
						chatActionStoreActions.setSelectedChat(chat);
						chatActionStoreActions.setIsDeleteModalOpen(true);
						break;
				}
			}}
		>
			<div className="mt-4 flex flex-1 flex-col space-y-3">
				<AppSidebarFolders />
				<PinnedChats />
				<AddFolderDialog />
				<UnpinnedChats />
				<DeleteChatAlertDialog />
				<ChatRenameDialog />
				<ShareChatDialog />
			</div>
		</ChatDndProvider>
	);
}
