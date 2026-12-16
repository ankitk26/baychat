import type { UseChatHelpers } from "@ai-sdk/react";
import { GlobeIcon, ArrowClockwiseIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { MenuCheckboxItem } from "@ui-sdk/react/menu";
import { useOpenRouterPreference } from "~/hooks/use-openrouter-preference";
import { api } from "~/lib/confect-api";
import { useConfectMutation } from "~/lib/confect-query";
import { getModelByOpenRouterId } from "~/lib/get-model-by-id";
import { useCustomizationStore } from "~/stores/customization-store";
import { modelStoreActions, useModelStore } from "~/stores/model-store";
import type { CustomUIMessage, Model } from "~/types";
import { DropdownMenuSeparatorWithText } from "./dropdown-menu-separator-with-text";
import ModelPicker from "./model-picker";
import { DropdownMenuItem } from "./ui/dropdown-menu";
import { Switch } from "./ui/switch";

type Props = {
	message: CustomUIMessage;
	regenerate: UseChatHelpers<CustomUIMessage>["regenerate"];
	// For user messages, pass the next assistant message to get the model that generated its response
	nextMessage?: CustomUIMessage;
};

export default function RetryModelDropdown(props: Props) {
	const { message, regenerate } = props;
	const { chatId } = useParams({ strict: false });
	const selectedModel = useModelStore((store) => store.selectedModel);
	const isWebSearchEnabled = useModelStore((store) => store.isWebSearchEnabled);
	const { value: persistedUseOpenRouter } = useOpenRouterPreference();
	const customSystemPrompt = useCustomizationStore(
		(store) => store.customSystemPrompt,
	);

	const deleteMessagesMutation = useMutation({
		mutationFn: useConfectMutation(api.messages.deleteMessagesByTimestamp),
	});

	const handleRetry = async (model: Model) => {
		if (!chatId) {
			return;
		}

		// Set the model selector to the model being used for retry
		modelStoreActions.setSelectedModel(model);

		const deletionAnchorMessage =
			message.role === "user" && props.nextMessage?.role === "assistant"
				? props.nextMessage
				: message;

		// Delete the previous assistant response and anything after it before retrying.
		// For user-message retries, anchoring on the next assistant message is more
		// reliable because user messages can be optimistic/local while the assistant
		// response is the persisted message we need to replace.
		deleteMessagesMutation.mutate({
			currentMessageSourceId: deletionAnchorMessage.id,
			chatId,
			// A failed response is stored with its error reason and must be
			// removed too, otherwise the persisted error banner would stay.
			deleteCurrentMessage:
				deletionAnchorMessage.role === "assistant" ||
				props.nextMessage?.metadata?.generationError !== undefined,
		});

		await regenerate({
			messageId: message.id,
			body: {
				model,
				isWebSearchEnabled,
				useOpenRouter: persistedUseOpenRouter,
				chatId,
				customSystemPrompt,
			},
		});
	};

	const handleRetryUsingSameModel = async () => {
		let modelToUse: Model | undefined;

		if (message.role === "assistant") {
			const originalModelId = message.metadata?.modelId;
			if (originalModelId) {
				modelToUse = getModelByOpenRouterId(originalModelId);
			}
		} else if (message.role === "user") {
			const nextMessage = props.nextMessage;
			if (nextMessage?.role === "assistant") {
				const originalModelId = nextMessage.metadata?.modelId;
				if (originalModelId) {
					modelToUse = getModelByOpenRouterId(originalModelId);
				}
			}
		}

		// Fall back to currently selected model if original model not found
		await handleRetry(modelToUse ?? selectedModel);
	};

	if (!chatId) {
		return null;
	}

	return (
		<ModelPicker
			onSelect={handleRetry}
			pinned
			trigger={<ArrowClockwiseIcon />}
			triggerProps={{ size: "icon", variant: "ghost" }}
			triggerTooltip="Retry message"
			contentClassName="w-60"
			header={
				<>
					<MenuCheckboxItem
						value="web-search"
						checked={isWebSearchEnabled}
						onCheckedChange={modelStoreActions.toggleIsWebSearch}
						// The focused row inverts (light pill in dark mode, dark
						// pill in light mode), so the switch needs highlighted-
						// state colors to stay legible on either surface.
						className="group/menu-row flex cursor-default items-center justify-between rounded-md px-2 py-2.5 text-xs outline-hidden select-none ring-inset focus:bg-accent focus:text-accent-foreground focus:ring-1 focus:ring-ring/40"
					>
						<span className="flex items-center gap-2">
							<GlobeIcon className="size-4" />
							Web Search
						</span>
						<span className="pointer-events-none">
							<Switch
								checked={isWebSearchEnabled}
								tabIndex={-1}
								onCheckedChange={() => {}}
								className="border-input shadow-xs dark:group-data-highlighted/menu-row:data-checked:bg-accent-foreground/40 dark:group-data-highlighted/menu-row:data-unchecked:bg-accent-foreground/40"
								thumbClassName="dark:group-data-highlighted/menu-row:data-unchecked:bg-accent-foreground dark:group-data-highlighted/menu-row:data-checked:bg-primary"
							/>
						</span>
					</MenuCheckboxItem>
					<DropdownMenuItem
						className="flex items-center gap-3 py-2.5 text-xs"
						onSelect={handleRetryUsingSameModel}
					>
						<ArrowClockwiseIcon className="size-4" />
						Retry same
					</DropdownMenuItem>
					<DropdownMenuSeparatorWithText>
						or switch model
					</DropdownMenuSeparatorWithText>
				</>
			}
		/>
	);
}
