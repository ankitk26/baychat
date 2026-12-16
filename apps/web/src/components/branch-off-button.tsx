import type { UseChatHelpers } from "@ai-sdk/react";
import { generateRandomUUID } from "@backend/generate-random-uuid";
import { ArrowClockwiseIcon, GitBranchIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useOpenRouterPreference } from "~/hooks/use-openrouter-preference";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
import { useSharedChatContext } from "~/providers/chat-provider";
import { useCustomizationStore } from "~/stores/customization-store";
import { modelStoreActions, useModelStore } from "~/stores/model-store";
import type { CustomUIMessage, Model } from "~/types";
import { DropdownMenuSeparatorWithText } from "./dropdown-menu-separator-with-text";
import ModelPicker from "./model-picker";
import { DropdownMenuItem } from "./ui/dropdown-menu";

type Props = {
	message: CustomUIMessage;
	sendMessage?: UseChatHelpers<CustomUIMessage>["sendMessage"];
};

export default function BranchOffButton({ message, sendMessage }: Props) {
	const { chatId } = useParams({ strict: false });
	const { clearChat } = useSharedChatContext();
	const navigate = useNavigate();

	const selectedModel = useModelStore((store) => store.selectedModel);
	const isWebSearchEnabled = useModelStore((store) => store.isWebSearchEnabled);

	const { value: persistedUseOpenRouter } = useOpenRouterPreference();
	const customSystemPrompt = useCustomizationStore(
		(store) => store.customSystemPrompt,
	);

	const branchOffChatMutation = useMutation({
		mutationFn: useConfectMutation(api.chats.branchOffChat),
	});
	const createMessageMutation = useMutation({
		mutationFn: useConfectMutation(api.messages.createMessage),
	});

	const handleBranchOff = (model: Model | null = null) => {
		if (!chatId) {
			return;
		}
		const branchChatUuid = generateRandomUUID();

		clearChat();
		navigate({
			to: "/chat/$chatId",
			params: { chatId: branchChatUuid },
		}).catch(() => {});

		branchOffChatMutation.mutate({
			branchedChatUuid: branchChatUuid,
			lastMessage: {
				id: message.id,
				role: message.role,
			},
			parentChatUuid: chatId,
		});

		if (model) {
			modelStoreActions.setSelectedModel(model);
		}

		if (message.role === "user" && sendMessage) {
			const sourceMessageId = generateRandomUUID();

			createMessageMutation.mutate({
				messageBody: {
					chatId: branchChatUuid,
					role: "user",
					sourceMessageId,
					parts: JSON.stringify(message.parts),
				},
			});

			sendMessage(
				{
					role: "user",
					id: sourceMessageId,
					parts: message.parts,
				},
				{
					body: {
						model,
						isWebSearchEnabled,
						useOpenRouter: persistedUseOpenRouter,
						chatId: branchChatUuid,
						customSystemPrompt,
					},
				},
			).catch(() => {});
		}
	};

	if (!chatId) {
		return null;
	}

	return (
		<ModelPicker
			onSelect={handleBranchOff}
			pinned
			trigger={<GitBranchIcon />}
			triggerProps={{ size: "icon", variant: "ghost" }}
			triggerTooltip="Branch off"
			contentClassName="w-60"
			header={
				<>
					<DropdownMenuItem
						className="flex items-center gap-3 py-2.5 text-xs"
						onSelect={() => {
							handleBranchOff(selectedModel);
						}}
					>
						<ArrowClockwiseIcon className="size-4" />
						Branch off
					</DropdownMenuItem>
					<DropdownMenuSeparatorWithText>
						or switch model
					</DropdownMenuSeparatorWithText>
				</>
			}
		/>
	);
}
