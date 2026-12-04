import { TrashIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
import { useSharedChatContext } from "~/providers/chat-provider";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "./ui/alert-dialog";
import { Button } from "./ui/button";

export default function DeleteAllChatsAlertDialog() {
	const { clearChat } = useSharedChatContext();
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const navigate = useNavigate();

	const deleteAllChatsMutation = useMutation({
		mutationFn: useConfectMutation(api.chats.deleteAll),
		onSuccess: () => {
			toast.success("All messages deleted");
			clearChat();
			navigate({ to: "/" });
		},
	});

	return (
		<AlertDialog
			onOpenChange={(val) => setIsDialogOpen(val)}
			open={isDialogOpen}
		>
			<AlertDialogTrigger
				render={
					<Button
						onClick={() => setIsDialogOpen(true)}
						size="icon"
						variant="ghost"
						className="h-6 w-6 shrink-0"
						title="Delete all chats"
					>
						<TrashIcon className="size-3.5" />
					</Button>
				}
			/>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete all chats</AlertDialogTitle>
					<AlertDialogDescription>
						Are you sure you want to delete all chats? This action cannot be
						undone.
					</AlertDialogDescription>
				</AlertDialogHeader>

				<AlertDialogFooter>
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						disabled={deleteAllChatsMutation.isPending}
						onClick={() => {
							toast.info("Deleting all chats...");
							deleteAllChatsMutation.mutate({});
						}}
					>
						{deleteAllChatsMutation.isPending ? "Deleting..." : "Delete"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
