import { useOpenRouterPreference } from "~/hooks/use-openrouter-preference";
import { useProviderApiKeyStatus } from "~/hooks/use-provider-api-key-status";
import { getAccessibleModels } from "~/lib/get-accessible-models";

export function useAccessibleModels() {
	const { status: apiKeyStatus } = useProviderApiKeyStatus();
	const { value: persistedUseOpenRouter } = useOpenRouterPreference();

	return getAccessibleModels(apiKeyStatus, persistedUseOpenRouter);
}
