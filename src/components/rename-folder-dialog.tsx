import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
import {
	folderActionStoreActions,
	useFolderActionStore,
} from "~/stores/folder-actions-store";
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

export default function RenameFolderDialog() {
	const selectedFolder = useFolderActionStore((store) => store.selectedFolder);
	const isRenameModalOpen = useFolderActionStore(
		(store) => store.isRenameModalOpen,
	);

	const [newFolderTitle, setNewFolderTitle] = useState("");

	useEffect(() => {
		if (selectedFolder?.title) {
			setNewFolderTitle(selectedFolder.title);
		}
	}, [selectedFolder?.title]);

	const renameFolderMutation = useMutation({
		mutationFn: useConfectMutation(api.folders.renameFolder),
		onSuccess: () => {
			toast.success("Folder renamed");
		},
		onError: () => {
			toast.error("Folder was not renamed", {
				description: "Please try again later",
			});
		},
		onSettled: () => {
			folderActionStoreActions.setIsRenameModalOpen(false);
			setNewFolderTitle("");
			folderActionStoreActions.setSelectedFolder(null);
		},
	});

	const handleSubmit = (e: FormEvent) => {
		e.preventDefault();
		e.stopPropagation();

		if (newFolderTitle === selectedFolder?.title) {
			return;
		}

		if (!selectedFolder?._id) {
			toast.error("No folder selected to rename.");
			return;
		}

		renameFolderMutation.mutate({
			folder: { id: selectedFolder._id, title: newFolderTitle },
		});
	};

	return (
		<Dialog
			onOpenChange={(open) =>
				folderActionStoreActions.setIsRenameModalOpen(open)
			}
			open={isRenameModalOpen}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Rename folder title</DialogTitle>
					<DialogDescription>
						Rename title for the folder "{selectedFolder?.title}"
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit}>
					<Input
						disabled={renameFolderMutation.isPending}
						onChange={(e) => setNewFolderTitle(e.target.value)}
						value={newFolderTitle}
					/>
				</form>

				<DialogFooter>
					<DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
					<Button
						disabled={
							renameFolderMutation.isPending ||
							selectedFolder?.title === newFolderTitle
						}
						onClick={handleSubmit}
					>
						{renameFolderMutation.isPending ? "Updating..." : "Update"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
