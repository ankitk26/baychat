import type { Doc } from "@convex/_generated/dataModel";
import { CopyIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { getMessageContentFromParts } from "~/lib/get-message-content-from-parts";
import type { CustomUIMessage } from "~/types";
import AIResponseContent from "./ai-response-content";
import AIResponseReasoning from "./ai-response-reasoning";
import AIResponseSources from "./ai-response-sources";
import { Tooltip, TooltipContent, TooltipTrigger } from "./app-tooltip";
import { Button } from "./ui/button";

type Props = {
	// SAFETY: only the message fields rendered below are required; saved
	// message snapshots with matching fields are also accepted here.
	message: Pick<
		Doc<"messages">,
		"sourceMessageId" | "chatId" | "parts" | "metadata" | "role"
	>;
	extraActions?: ReactNode;
};

export default function ReadOnlyAssistantMessage({
	message,
	extraActions,
}: Props) {
	// SAFETY: message.metadata is JSON serialized CustomUIMessage metadata,
	// written by the send-message flow.
	const messageMetadata = JSON.parse(
		message.metadata ?? "{}",
	) as CustomUIMessage["metadata"];

	const messageContent = getMessageContentFromParts(JSON.parse(message.parts));
	const messageId = message.sourceMessageId;
	// SAFETY: message.parts is JSON serialized CustomUIMessage parts, written
	// by the send-message flow.
	const messageParts = JSON.parse(message.parts) as CustomUIMessage["parts"];

	return (
		<div className="group/message space-y-6">
			<AIResponseReasoning
				messageContent={messageContent}
				messageId={messageId}
				parts={messageParts}
			/>
			<AIResponseContent
				messageContent={messageContent}
				messageId={messageId}
			/>
			<AIResponseSources parts={messageParts} />
			<div className="flex items-center gap-6 opacity-100 transition-opacity duration-200 md:opacity-0 md:group-hover/message:opacity-100">
				<div className="flex items-center gap-1">
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									onClick={async () => {
										await navigator.clipboard.writeText(messageContent);
										toast.success("Copied to clipboard");
									}}
									size="icon"
									variant="ghost"
								/>
							}
						>
							<CopyIcon />
						</TooltipTrigger>
						<TooltipContent>Copy to clipboard</TooltipContent>
					</Tooltip>

					{extraActions}

					<span className="text-xs text-muted-foreground">
						{messageMetadata?.modelName}
					</span>
				</div>
			</div>
		</div>
	);
}
