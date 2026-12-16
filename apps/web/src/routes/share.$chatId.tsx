import { createFileRoute } from "@tanstack/react-router";
import { AppSidebar } from "~/components/app-sidebar";
import ReadOnlyChatMessages from "~/components/read-only-chat-messages";
import { ThemeToggler } from "~/components/theme-toggle";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { api } from "~/lib/confect-api";
import { confectQuery } from "~/lib/confect-query";
import { authQueryOptions } from "~/queries/auth-query";

export const Route = createFileRoute("/share/$chatId")({
	beforeLoad: async ({ context }) => {
		const auth = await context.queryClient.fetchQuery(authQueryOptions);
		return { auth };
	},
	loader: ({ context, params }) => {
		context.queryClient
			.ensureQueryData(
				confectQuery(api.messages.getSharedChatMessages, {
					sharedChatUuid: params.chatId,
				}),
			)
			.catch(() => {});
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { auth } = Route.useRouteContext();

	if (auth) {
		return (
			<SidebarProvider>
				<AppSidebar />
				<SidebarInset>
					<ReadOnlyChatMessages />
				</SidebarInset>
			</SidebarProvider>
		);
	}

	return (
		<>
			<div className="mx-auto flex w-1/2 items-center justify-center">
				<ThemeToggler />
			</div>
			<ReadOnlyChatMessages />
		</>
	);
}
