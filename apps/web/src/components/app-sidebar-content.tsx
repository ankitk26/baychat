import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {
	ChatDndProvider,
	type ChatDropTarget,
} from "~/components/chat-dnd-provider";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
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
		onSuccess: () => {
			toast.success("Chat pinned");
		},
		onError: () => {
			toast.error("Could not pin chat", {
				description: "Please try again later",
			});
		},
	});

	return (
		<ChatDndProvider
			onDrop={(chatId, target: ChatDropTarget) => {
				// SAFETY: the drag keys are the same Convex ids the sidebar rows
				// carry as strings via their data attributes.
				switch (target.kind) {
					case "folder":
						updateChatFolderMutation.mutate({
							// SAFETY: the drag row carried the chat id as a string.
							chatId: chatId as Id<"chats">,
							// SAFETY: the drag row carried the folder id as a string.
							folderId: target.folderId as Id<"folders">,
						});
						break;
					case "unfiled":
						updateChatFolderMutation.mutate({
							// SAFETY: the drag row carried the chat id as a string.
							chatId: chatId as Id<"chats">,
							folderId: undefined,
						});
						break;
					case "pinned":
						setChatPinMutation.mutate({
							chat: {
								// SAFETY: the drag row carried the chat id as a string.
								chatId: chatId as Id<"chats">,
								isPinned: true,
							},
						});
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
