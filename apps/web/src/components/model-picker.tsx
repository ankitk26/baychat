import type { MenuProps } from "@ui-sdk/react/menu";
import { useRef } from "react";
import { useAccessibleModels } from "~/hooks/use-accessible-models";
import type { ModelWithAvailability } from "~/types";
import { Tooltip, TooltipContent, TooltipTrigger } from "./app-tooltip";
import ModelProviderIcon from "./model-provider-icon";
import PinnedModelsSection from "./pinned-models-section";
import ProviderModelList from "./provider-model-list";
import { Button } from "./ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuPortal,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu";

type ModelPickerProps = {
	onSelect: (model: ModelWithAvailability) => void | Promise<void>;
	/** What renders inside the trigger button. */
	trigger: React.ReactNode;
	triggerProps?: React.ComponentProps<typeof Button>;
	/** Renders the trigger inside a tooltip with this label. */
	triggerTooltip?: string;
	/** Global keyboard shortcut that opens the menu from anywhere. */
	shortcut?: string;
	open?: boolean;
	onOpenChange?: MenuProps["onOpenChange"];
	/** Shows the pinned-models section above the provider submenus. */
	pinned?: boolean;
	/** Extra content above the model list, like "retry same". */
	header?: React.ReactNode;
	contentClassName?: string;
};

export default function ModelPicker({
	onSelect,
	trigger,
	triggerProps,
	triggerTooltip,
	shortcut,
	open,
	onOpenChange,
	pinned,
	header,
	contentClassName,
}: ModelPickerProps) {
	const accessibleModels = useAccessibleModels();
	const contentRef = useRef<HTMLDivElement>(null);
	const button = <Button {...triggerProps} />;

	const handleOpenChange: MenuProps["onOpenChange"] = (next, details) => {
		onOpenChange?.(next, details);
		if (
			next &&
			(details.reason === "shortcut" || details.reason === "imperative")
		) {
			// Shortcut and imperative opens don't move focus into the menu, so
			// arrow-key navigation would not start until an item is focused.
			requestAnimationFrame(() => {
				const firstItem = contentRef.current?.querySelector<HTMLElement>(
					'[data-slot="menu-item"]',
				);
				firstItem?.focus();
			});
		}
	};

	return (
		<DropdownMenu open={open} onOpenChange={handleOpenChange}>
			<DropdownMenuTrigger
				shortcut={shortcut}
				render={triggerTooltip ? <TooltipTrigger render={button} /> : button}
			>
				{trigger}
			</DropdownMenuTrigger>
			{triggerTooltip && (
				<Tooltip>
					<TooltipContent>{triggerTooltip}</TooltipContent>
				</Tooltip>
			)}
			<DropdownMenuContent ref={contentRef} className={contentClassName}>
				{header}
				{pinned && (
					<PinnedModelsSection
						accessibleModels={accessibleModels}
						onSelect={onSelect}
					/>
				)}
				{accessibleModels.map((provider) => (
					<DropdownMenuSub key={provider.key}>
						<DropdownMenuSubTrigger className="flex items-center gap-3 py-2.5 text-xs">
							<ModelProviderIcon provider={provider.key} />
							{provider.provider}
						</DropdownMenuSubTrigger>
						<DropdownMenuPortal>
							<DropdownMenuSubContent
								// Cap the width to the space beside the popup, so a wide
								// submenu never overflows the viewport edge and gets
								// shifted back onto the parent menu.
								className="w-max max-w-(--available-width)"
								sideOffset={10}
							>
								<ProviderModelList
									models={provider.models}
									onSelect={onSelect}
								/>
							</DropdownMenuSubContent>
						</DropdownMenuPortal>
					</DropdownMenuSub>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
