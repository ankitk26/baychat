import { Id } from "@convex/_generated/dataModel";
import { useMutation } from "@tanstack/react-query";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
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

type Props = {
	storageId: Id<"_storage">;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

export default function DeleteImageDialog({
	storageId,
	open,
	onOpenChange,
}: Props) {
	const deleteImageGenerationMutation = useMutation({
		mutationFn: useConfectMutation(api.imageGenerations.deleteImage),
		onSuccess: () => {
			onOpenChange(false);
		},
	});

	const handleDelete = () => {
		deleteImageGenerationMutation.mutate({ storageId });
	};

	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete image</AlertDialogTitle>
					<AlertDialogDescription>
						Are you sure you want to delete this image? This action cannot be
						undone.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						onClick={handleDelete}
						disabled={deleteImageGenerationMutation.isPending}
					>
						{deleteImageGenerationMutation.isPending ? "Deleting..." : "Delete"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
