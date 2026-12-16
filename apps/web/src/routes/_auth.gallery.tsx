import { ImagesIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import GeneratedImageViewer from "~/components/generated-image-viewer";
import PageShell from "~/components/page-shell";
import { Skeleton } from "~/components/ui/skeleton";
import { api } from "~/lib/confect-api";
import { confectQuery } from "~/lib/confect-query";

export const Route = createFileRoute("/_auth/gallery")({
	component: RouteComponent,
	loader: async ({ context }) =>
		context.queryClient.ensureQueryData(
			confectQuery(api.imageGenerations.getAll),
		),
});

function RouteComponent() {
	const { data: imageGenerations, isLoading } = useQuery(
		confectQuery(api.imageGenerations.getAll),
	);

	return (
		<PageShell
			className="space-y-4 md:pt-8 lg:space-y-6 lg:px-12"
			collapsedWidthClass="max-w-7xl"
			expandedWidthClass="max-w-none"
		>
			{isLoading ? (
				// 12 skeletons divides evenly into 2, 3 and 4 columns, so
				// every placeholder column ends flush.
				<div className="columns-2 gap-3 sm:columns-3 lg:columns-4 lg:gap-4">
					{Array.from({ length: 12 }).map((_, i) => (
						<Skeleton
							key={i}
							className="mb-3 aspect-square rounded-lg lg:mb-4"
						/>
					))}
				</div>
			) : imageGenerations?.length === 0 ? (
				<div className="py-12 text-center text-muted-foreground">
					<ImagesIcon className="mx-auto mb-4 h-12 w-12 opacity-50" />
					<p className="text-lg font-medium">No images yet</p>
					<p className="text-sm">Generated images will appear here</p>
				</div>
			) : (
				<div className="columns-2 gap-3 sm:columns-3 lg:columns-4 lg:gap-4">
					{imageGenerations?.map((image) => (
						<div key={image._id} className="mb-3 break-inside-avoid lg:mb-4">
							<GeneratedImageViewer
								alt="Generated"
								imageUrl={image.generatedImageUrl}
								storageId={image.storageId}
							/>
						</div>
					))}
				</div>
			)}
		</PageShell>
	);
}
