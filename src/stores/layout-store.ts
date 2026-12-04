import { useSelector } from "@tanstack/react-store";
import { Store } from "@tanstack/store";
import * as Schema from "effect/Schema";
import { isBrowser } from "~/lib/environment";
import { STORAGE_KEYS } from "~/lib/storage-keys";

const layoutStateSchema = Schema.Struct({ isExpanded: Schema.Boolean });
const decodeLayoutState = Schema.decodeUnknownOption(layoutStateSchema, {
	onExcessProperty: "ignore",
});

type LayoutStoreState = {
	isExpanded: boolean;
};

const STORAGE_KEY = STORAGE_KEYS.layout;

const getInitialState = (): LayoutStoreState => {
	if (!isBrowser()) {
		return { isExpanded: false };
	}
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored) {
			const result = decodeLayoutState(JSON.parse(stored));
			if (result._tag === "Some") {
				return result.value;
			}
		}
	} catch {
		// Ignore parse errors
	}
	return { isExpanded: false };
};

const layoutStore = new Store<LayoutStoreState>(getInitialState());

layoutStore.subscribe(() => {
	if (isBrowser()) {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(layoutStore.state));
		} catch {
			// Storage unavailable
		}
	}
});

export const useLayoutStore = <T>(
	selector: (state: LayoutStoreState) => T,
): T => useSelector(layoutStore, selector);

export const layoutStoreActions = {
	toggleExpanded: () => {
		layoutStore.setState((prev) => ({ ...prev, isExpanded: !prev.isExpanded }));
	},
};
