import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
import {
	folderActionStoreActions,
	useFolderActionStore,
} from "~/stores/folder-actions-store";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "./ui/alert-dialog";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";

export default function DeleteFolderAlertDialog() {
	const selectedFolder = useFolderActionStore((store) => store.selectedFolder);
	const isDeleteModalOpen = useFolderActionStore(
		(store) => store.isDeleteModalOpen,
	);

	const [deleteAllChats, setDeleteAllChats] = useState(false);

	const deleteFolderMutation = useMutation({
		mutationFn: useConfectMutation(api.folders.deleteFolder),
		onSuccess: () => {
			toast.success("Folder was deleted");
			folderActionStoreActions.setIsDeleteModalOpen(false);
			folderActionStoreActions.setSelectedFolder(null);
			setDeleteAllChats(false);
			// navigate({ to: "/" });
		},
		onError: () => {
			toast.error("Folder was not deleted", {
				description: "Please try again later",
			});
			folderActionStoreActions.setSelectedFolder(null);
		},
	});

	return (
		<AlertDialog
			onOpenChange={(open) =>
				folderActionStoreActions.setIsDeleteModalOpen(open)
			}
			open={isDeleteModalOpen}
		>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete folder</AlertDialogTitle>
					<AlertDialogDescription>
						Are you sure you want to delete the folder "{selectedFolder?.title}
						"? This action cannot be undone.
					</AlertDialogDescription>
				</AlertDialogHeader>

				{selectedFolder?.chats && selectedFolder?.chats.length > 0 && (
					<div className="flex items-center space-x-2 py-2">
						<Switch
							checked={deleteAllChats}
							disabled={deleteFolderMutation.isPending}
							id="delete-chats"
							onCheckedChange={setDeleteAllChats}
						/>
						<Label className="text-sm" htmlFor="delete-chats">
							Also delete all chats in this folder
						</Label>
					</div>
				)}

				<AlertDialogFooter>
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						disabled={deleteFolderMutation.isPending}
						onClick={() => {
							if (!selectedFolder?._id) {
								toast.error("No folder selected", {
									description: "Please select a folder to delete.",
								});
								return;
							}
							deleteFolderMutation.mutate({
								folderId: selectedFolder._id,
								deleteChatsFlag: deleteAllChats,
							});
						}}
					>
						{deleteFolderMutation.isPending ? "Deleting..." : "Delete"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
