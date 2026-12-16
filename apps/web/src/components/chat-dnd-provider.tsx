import type { Id } from "@convex/_generated/dataModel";
import { createContext, useContext, useMemo } from "react";

export type DraggableChat = {
	_id: Id<"chats">;
	title: string;
	uuid: string;
	isPinned: boolean;
};

export type ChatDropTarget =
	| { kind: "folder"; folderId: string }
	| { kind: "unfiled" }
	| { kind: "pinned" }
	| { kind: "delete" };

type ChatDndContextValue = {
	/** Fires on drop with the dragged chat and where it landed. */
	onDrop: (chat: DraggableChat, target: ChatDropTarget) => void;
};

const ChatDndContext = createContext<ChatDndContextValue | null>(null);

export function ChatDndProvider({
	onDrop,
	children,
}: ChatDndContextValue & { children: React.ReactNode }) {
	const value = useMemo(() => ({ onDrop }), [onDrop]);
	return (
		<ChatDndContext.Provider value={value}>{children}</ChatDndContext.Provider>
	);
}

export function useChatDnd() {
	// SAFETY: useChatDnd is only called from inside the provider, where the
	// context value is always the full ChatDndContextValue.
	return useContext(ChatDndContext) as ChatDndContextValue;
}
