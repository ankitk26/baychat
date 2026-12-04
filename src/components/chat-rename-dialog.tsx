import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
import {
	chatActionStoreActions,
	useChatActionStore,
} from "~/stores/chat-actions-store";
import { Button } from "./ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";

export default function ChatRenameDialog() {
	const selectedChat = useChatActionStore((store) => store.selectedChat);
	const isRenameModalOpen = useChatActionStore(
		(store) => store.isRenameModalOpen,
	);
	const [newChatTitle, setNewChatTitle] = useState("");

	useEffect(() => {
		if (selectedChat?.title) {
			setNewChatTitle(selectedChat.title);
		}
	}, [selectedChat?.title]);

	const renameChatMutation = useMutation({
		mutationFn: useConfectMutation(api.chats.updateChatTitle),
		onSuccess: () => {
			toast.success("Chat renamed");
		},
		onError: () => {
			toast.error("Chat was not renamed", {
				description: "Please try again later",
			});
		},
		onSettled: () => {
			chatActionStoreActions.setIsRenameModalOpen(false);
			setNewChatTitle("");
			chatActionStoreActions.setSelectedChat(null);
		},
	});

	const handleSubmit = (e: FormEvent) => {
		e.preventDefault();
		e.stopPropagation();

		if (newChatTitle === selectedChat?.title) {
			return;
		}

		if (!selectedChat?._id) {
			toast.error("No chat selected to rename.");
			return;
		}

		renameChatMutation.mutate({
			chat: { chatId: selectedChat._id, title: newChatTitle },
		});
	};

	useEffect(() => {
		setNewChatTitle(selectedChat?.title ?? "");
	}, []);

	return (
		<Dialog
			onOpenChange={(open) => chatActionStoreActions.setIsRenameModalOpen(open)}
			open={isRenameModalOpen}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Rename chat title</DialogTitle>
					<DialogDescription>
						Rename title for the chat "{selectedChat?.title}"
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit}>
					<Input
						aria-label="New chat title"
						autoFocus
						disabled={renameChatMutation.isPending}
						onChange={(event) => setNewChatTitle(event.currentTarget.value)}
						value={newChatTitle}
					/>
				</form>
				<DialogFooter>
					<DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
					<Button
						disabled={
							renameChatMutation.isPending ||
							selectedChat?.title === newChatTitle
						}
						onClick={handleSubmit}
					>
						{renameChatMutation.isPending ? "Updating..." : "Update"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
