import {
	Tooltip,
	TooltipContent as ShadcnTooltipContent,
	TooltipTrigger,
} from "~/components/ui/tooltip";
import { cn } from "~/lib/utils";

function TooltipContent({
	className,
	...props
}: React.ComponentProps<typeof ShadcnTooltipContent>) {
	return (
		<ShadcnTooltipContent
			className={cn("[&>*:last-child]:hidden", className)}
			{...props}
		/>
	);
}

export function TooltipProvider({
	children,
}: React.ComponentProps<typeof Tooltip>) {
	// ui-sdk tooltips need no provider; kept so old call sites keep working.
	return <>{children}</>;
}

export { Tooltip, TooltipTrigger, TooltipContent };
