import { CopyIcon, TextAlignLeftIcon } from "@phosphor-icons/react";
import { useTheme } from "better-themes";
import { type HTMLAttributes, type ReactNode } from "react";
import { type ExtraProps } from "react-markdown";
import ShikiHighlighter, { isInlineCode } from "react-shiki";
import { toast } from "sonner";
import { cn } from "~/lib/utils";
import {
	appearanceStoreActions,
	useAppearanceStore,
} from "~/stores/appearance-store";
import { Tooltip, TooltipContent, TooltipTrigger } from "./app-tooltip";
import { Button } from "./ui/button";
import { Toggle } from "./ui/toggle";

type CodeHighlightProps = HTMLAttributes<HTMLElement> & ExtraProps;

const isStringNode = (value: ReactNode): value is string =>
	typeof value === "string";

export default function CodeHighlight({
	className,
	children,
	node,
}: CodeHighlightProps) {
	const { theme } = useTheme();
	const isWrap = useAppearanceStore((s) => s.wrapCodeBlocks);

	const match = className?.match(/language-(\w+)/);
	const language = match ? match[1] : undefined;

	// SAFETY: react-shiki bundles its own hast Element type, which is
	// structurally incompatible with @types/hast at the type level but
	// identical at runtime.
	const isInline: boolean | undefined = node
		? isInlineCode(node as Parameters<typeof isInlineCode>[0])
		: undefined;
	// SAFETY: react-markdown hands code blocks their text as a plain
	// string, or a flat list whose text nodes are the code content.
	const codeContent = Array.isArray(children)
		? children.filter(isStringNode).join("")
		: isStringNode(children)
			? children
			: "";

	if (isInline) {
		return (
			<code className="not-prose my-10 rounded-sm bg-secondary px-2 py-1 text-sm">
				{children}
			</code>
		);
	}

	return (
		<div className="w-full max-w-full">
			<div className="flex items-center justify-between rounded-tl-lg rounded-tr-lg bg-card-foreground/10 px-4 text-sm text-secondary-foreground dark:bg-secondary">
				<span className="font-mono font-light">{language ?? "txt"}</span>
				<div className="my-0.5 flex items-center gap-2">
					<Tooltip>
						<TooltipTrigger
							render={
								<Toggle
									pressed={isWrap}
									onPressedChange={appearanceStoreActions.toggleWrapCodeBlocks}
									size="sm"
								/>
							}
						>
							<TextAlignLeftIcon />
						</TooltipTrigger>
						<TooltipContent>
							{isWrap ? "Disable wrap" : "Enable wrap"}
						</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									className="dark:hover:bg-background/20"
									onClick={async () => {
										await navigator.clipboard.writeText(codeContent);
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
				</div>
			</div>

			<div
				className={cn(
					"w-full max-w-full rounded-br-lg rounded-bl-lg border-r border-b border-l bg-background text-xs sm:text-sm dark:border-0 dark:bg-code-dark",
					isWrap ? "break-all whitespace-pre-wrap" : "overflow-x-auto",
				)}
			>
				<ShikiHighlighter
					className={cn(
						"text-sm",
						isWrap &&
							"[&_code]:break-all [&_code]:!whitespace-pre-wrap [&_pre]:break-all [&_pre]:!whitespace-pre-wrap",
					)}
					delay={150}
					language={language}
					showLanguage={false}
					theme={theme === "light" ? "vitesse-light" : "vesper"}
				>
					{codeContent}
				</ShikiHighlighter>
			</div>
		</div>
	);
}
