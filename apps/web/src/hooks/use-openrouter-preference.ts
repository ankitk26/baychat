import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { api } from "~/lib/confect-api";
import { confectQuery } from "~/lib/confect-query";
import {
	apiKeyPreferencesStoreActions,
	useApiKeyPreferencesStore,
} from "~/stores/persisted-api-keys-store";

export function useOpenRouterPreference() {
	const localPreference = useApiKeyPreferencesStore(
		(state) => state.persistedUseOpenRouter,
	);
	const { data, isLoading } = useQuery({
		...confectQuery(api.userSettings.getUseOpenRouter, {}),
	});
	const hasProfilePreference = data !== undefined && data !== null;

	useEffect(() => {
		if (hasProfilePreference) {
			apiKeyPreferencesStoreActions.clearLocalPreference();
		}
	}, [hasProfilePreference]);

	return {
		value: data ?? localPreference,
		hasProfilePreference,
		isLoading,
	};
}
