import { generateRandomUUID } from "@backend/generate-random-uuid";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import Chat from "~/components/chat";

export const Route = createFileRoute("/_auth/")({
	component: RouteComponent,
});

function RouteComponent() {
	const chatId = useMemo(() => generateRandomUUID(), []);

	return <Chat chatId={chatId} dbMessages={[]} />;
}
