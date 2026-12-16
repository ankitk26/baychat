import { useSelector } from "@tanstack/react-store";
import {
	bindDrag,
	bindDragPreview,
	createAutoScroll,
	dragThreshold,
	type DragPreview,
} from "@ui-sdk/core";
import { useMemo } from "react";
import {
	useChatDnd,
	type ChatDropTarget,
	type DraggableChat,
} from "~/components/chat-dnd-provider";
import {
	chatDndStore,
	chatDndStoreActions,
	DELETE_TARGET,
	PINNED_TARGET,
	UNFILED_TARGET,
} from "~/stores/chat-dnd-store";

const findFolderId = (x: number, y: number) => {
	// The preview copy ignores the pointer, so this sees the real row.
	const under = document.elementFromPoint(x, y);
	return (
		under?.closest<HTMLElement>("[data-folder-target]")?.dataset.folderTarget ??
		null
	);
};

/** Starts a pointer drag of a chat row; it can be filed or sent to delete. */
export function useChatDrag(chat: DraggableChat) {
	const { onDrop } = useChatDnd();
	const chatId = chat._id;
	const dragging = useSelector(chatDndStore, (s) => s.draggedChatId === chatId);

	const onPointerDown = useMemo(
		() => (event: React.PointerEvent<HTMLElement>) => {
			// Touch drags the list itself; filing happens through the chat's
			// "move to folder" menu there.
			if (event.button !== 0 || event.pointerType === "touch") {
				return;
			}
			const el = event.currentTarget;
			let lastX = event.clientX;
			let lastY = event.clientY;
			let preview: DragPreview | undefined;
			let overFolderId: string | null = null;
			// onEnd also runs for plain clicks where the drag never
			// started, so only treat a release as a drop after onStart.
			let didStart = false;
			// The section the drag started in; a release over it is a
			// no-op, not a drop (a jittery click must not re-pin or
			// re-file the chat).
			let sourceTargetId: string | null = null;
			const scroll = createAutoScroll({
				onScroll: () => {
					overFolderId = findFolderId(lastX, lastY);
					chatDndStoreActions.setOverFolderId(overFolderId);
				},
			});

			bindDrag(el, event.nativeEvent, {
				threshold: dragThreshold,
				cancelOnEscape: true,
				onStart: (startEvent) => {
					didStart = true;
					sourceTargetId = findFolderId(startEvent.clientX, startEvent.clientY);
					preview = bindDragPreview(el, { x: lastX, y: lastY });
					chatDndStoreActions.setDraggedChatId(chatId);
				},
				onMove: ({ x, y }) => {
					lastX = x;
					lastY = y;
					preview?.move(x, y);
					scroll.update(x, y);
					overFolderId = findFolderId(x, y);
					chatDndStoreActions.setOverFolderId(overFolderId);
				},
				onEnd: (_endEvent, canceled) => {
					// A scroll frame can land after the pointer stopped, so
					// trust the last hover unless the drag was canceled.
					const hit = canceled
						? null
						: (findFolderId(lastX, lastY) ?? overFolderId);
					let target: ChatDropTarget | null = null;
					if (didStart && hit !== null && hit !== sourceTargetId) {
						target =
							hit === DELETE_TARGET
								? { kind: "delete" }
								: hit === UNFILED_TARGET
									? { kind: "unfiled" }
									: hit === PINNED_TARGET
										? { kind: "pinned" }
										: { kind: "folder", folderId: hit };
					}
					scroll.stop();
					preview?.remove();
					chatDndStoreActions.setDraggedChatId(null);
					chatDndStoreActions.setOverFolderId(null);
					if (target !== null) {
						onDrop(chat, target);
					}
				},
			});
		},
		[chat, onDrop],
	);

	return { dragging, onPointerDown };
}

/** Drop-target registration and highlight state for a folder row. */
export function useChatDropTarget(target: string) {
	const over = useSelector(chatDndStore, (s) => s.overFolderId === target);
	return {
		over,
		// SAFETY: a data attribute object is always valid element attributes.
		dragTargetProps: {
			"data-folder-target": target,
		} as React.HTMLAttributes<HTMLElement>,
	};
}
