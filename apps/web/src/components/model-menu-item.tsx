import { KeyIcon } from "@phosphor-icons/react";
import { usePinnedModels } from "~/hooks/use-pinned-models";
import type { ModelWithAvailability } from "~/types";
import ModelInputIndicators from "./model-input-indicators";
import ModelPinButton from "./model-pin-button";
import ModelProviderIcon from "./model-provider-icon";
import { DropdownMenuItem } from "./ui/dropdown-menu";

// OpenRouter model id prefixes don't match our provider keys exactly
// (e.g. "x-ai" → "xai"), so map them for the provider icon.
const PROVIDER_KEY_BY_MODEL_PREFIX = {
	google: "google",
	openai: "openai",
	anthropic: "anthropic",
	"x-ai": "xai",
	deepseek: "deepseek",
	moonshotai: "moonshot",
	"z-ai": "zai",
	minimax: "minimax",
	xiaomi: "xiaomi",
	meta: "meta",
	typesafe: "typesafe",
} as const;

type Props = {
	model: ModelWithAvailability;
	onSelect: (model: ModelWithAvailability) => void | Promise<void>;
	showPin?: boolean;
};

export default function ModelMenuItem({ model, onSelect, showPin }: Props) {
	const { isPinned, togglePinned } = usePinnedModels();
	const modelPrefix = model.openRouterModelId.split("/")[0];
	const providerKey =
		Object.entries(PROVIDER_KEY_BY_MODEL_PREFIX).find(
			([prefix]) => prefix === modelPrefix,
		)?.[1] ?? "openrouter";
	const pinned = isPinned(model.openRouterModelId);

	const handleSpacePin = (event: React.KeyboardEvent<HTMLElement>) => {
		// Space pins/unpins instead of selecting. Capture-phase so the
		// menu's own Space activation handler never sees the event.
		if (event.key !== " " || showPin === false) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();

		// Unpinning removes this row from the menu and drops focus to the
		// page. Remember the row's position and put focus on whatever item
		// takes its place once the list re-renders.
		const menu = event.currentTarget.closest<HTMLElement>(
			'[data-slot="menu-content"]',
		);
		const items = Array.from(
			menu?.querySelectorAll<HTMLElement>('[data-slot="menu-item"]') ?? [],
		);
		const index = items.indexOf(event.currentTarget);

		togglePinned(model.openRouterModelId);

		requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				const nextItems = Array.from(
					menu?.querySelectorAll<HTMLElement>('[data-slot="menu-item"]') ?? [],
				);
				const target =
					nextItems.length === 0
						? undefined
						: nextItems[Math.min(Math.max(index, 0), nextItems.length - 1)];
				(target ?? menu)?.focus();
			});
		});
	};

	return (
		<DropdownMenuItem
			className="relative py-2.5 text-xs whitespace-nowrap"
			disabled={!model.isAvailable}
			onSelect={async () => {
				await onSelect(model);
			}}
			onKeyDownCapture={handleSpacePin}
		>
			<ModelProviderIcon provider={providerKey} />
			{model.name}
			<span className="ml-auto flex shrink-0 items-center gap-0.5 pr-8">
				<ModelInputIndicators openRouterModelId={model.openRouterModelId} />
				{!model.isAvailable && <KeyIcon className="size-3" />}
			</span>
			{showPin !== false && (
				<ModelPinButton
					isPinned={pinned}
					onToggle={() => togglePinned(model.openRouterModelId)}
				/>
			)}
		</DropdownMenuItem>
	);
}
