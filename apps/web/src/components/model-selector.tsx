import { CaretDownIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useOpenRouterPreference } from "~/hooks/use-openrouter-preference";
import { useProviderApiKeyStatus } from "~/hooks/use-provider-api-key-status";
import { api } from "~/lib/confect-api";
import { confectQuery } from "~/lib/confect-query";
import { modelStoreActions, useModelStore } from "~/stores/model-store";
import ModelPicker from "./model-picker";

export default function ModelSelector() {
	const selectedModel = useModelStore((store) => store.selectedModel);

	const { status: apiKeyStatus } = useProviderApiKeyStatus();
	const { value: persistedUseOpenRouter } = useOpenRouterPreference();
	const hasOwnKey = persistedUseOpenRouter
		? apiKeyStatus.openrouter
		: apiKeyStatus.gemini ||
			apiKeyStatus.openai ||
			apiKeyStatus.anthropic ||
			apiKeyStatus.xai;
	const { data: trialUsage } = useQuery({
		...confectQuery(api.trial.getUsage, {}),
		enabled: !hasOwnKey,
	});

	return (
		<ModelPicker
			shortcut="mod+/"
			pinned
			contentClassName="w-max min-w-60"
			triggerProps={{ variant: "outline" }}
			onSelect={(model) => {
				modelStoreActions.setSelectedModel(model);
			}}
			trigger={
				<>
					{selectedModel.name}
					{!hasOwnKey && trialUsage && (
						<span className="ml-1 text-[11px] text-muted-foreground">
							{trialUsage.remaining} free left
						</span>
					)}
					<CaretDownIcon />
				</>
			}
		/>
	);
}
