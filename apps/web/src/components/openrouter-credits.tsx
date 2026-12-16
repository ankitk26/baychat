import { useQuery } from "@tanstack/react-query";
import { Meter, MeterIndicator, MeterTrack } from "@ui-sdk/react/meter";
import { cn } from "~/lib/utils";
import { getOpenRouterCredits } from "~/server-fns/get-openrouter-credits";

export const openRouterCreditsQueryKey = ["openrouter-credits"] as const;

type Props = {
	hasOpenRouterKey: boolean;
};

const formatCredits = (value: number) =>
	`$${value.toLocaleString(undefined, {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})}`;

export default function OpenRouterCredits(props: Props) {
	const { data: credits } = useQuery({
		queryKey: openRouterCreditsQueryKey,
		queryFn: () => getOpenRouterCredits(),
		enabled: props.hasOpenRouterKey,
		staleTime: 30_000,
	});

	if (!props.hasOpenRouterKey || !credits || credits.total <= 0) {
		return null;
	}

	const isRunningLow = credits.remaining <= 1;

	return (
		<div className="space-y-1.5">
			<p
				className={cn(
					"text-sm",
					isRunningLow ? "text-destructive" : "text-muted-foreground",
				)}
			>
				{formatCredits(credits.remaining)} of {formatCredits(credits.total)}{" "}
				OpenRouter credits left
			</p>
			<Meter
				aria-label="OpenRouter credits used"
				value={credits.used}
				max={credits.total}
				getValueLabel={(value, details) =>
					`${formatCredits(details.max - value)} of ${formatCredits(details.max)} credits left`
				}
			>
				<MeterTrack className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
					<MeterIndicator
						className={cn(
							"h-full rounded-full",
							isRunningLow ? "bg-destructive" : "bg-primary",
						)}
					/>
				</MeterTrack>
			</Meter>
		</div>
	);
}
