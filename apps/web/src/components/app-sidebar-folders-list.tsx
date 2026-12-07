import { useSuspenseQuery } from "@tanstack/react-query";
import { api } from "~/lib/confect-api";
import { confectQuery } from "~/lib/confect-query";
import AppSidebarFolderItem from "./app-sidebar-folder-item";
import { SidebarMenu } from "./ui/sidebar";

export default function AppSidebarFoldersList() {
	const { data: folders } = useSuspenseQuery(
		confectQuery(api.folders.getFoldersWithChats),
	);

	if (folders.length === 0) {
		return (
			<SidebarMenu>
				<p className="px-2 py-1 text-xs text-sidebar-foreground/70">
					No folders
				</p>
			</SidebarMenu>
		);
	}

	return (
		<SidebarMenu>
			{folders.map((folder) => (
				<AppSidebarFolderItem folder={folder} key={folder._id} />
			))}
		</SidebarMenu>
	);
}
