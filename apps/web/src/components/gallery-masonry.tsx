import { Ref } from "@confect/core";
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from "react";
import { api } from "~/lib/confect-api";
import { isBrowser } from "~/lib/environment";
import GeneratedImageViewer from "./generated-image-viewer";

export type GalleryImage = Ref.Returns<
	typeof api.imageGenerations.getAll
>[number];

type Props = {
	images: readonly GalleryImage[];
};

// Matches the tailwind sm/lg breakpoints used by the sidebar page shell.
const columnCountFor = (width: number) =>
	width < 640 ? 2 : width < 1024 ? 3 : 4;

const initialColumnCount = () =>
	isBrowser() ? columnCountFor(window.innerWidth) : 4;

/**
 * Masonry that keeps the images' date order reading left to right:
 * each image is placed into the currently shortest column. Aspect
 * ratios come from the browser; until an image's is known it is
 * assumed square, and its column is corrected once it loads.
 */
export default function GalleryMasonry({ images }: Props) {
	const containerRef = useRef<HTMLDivElement>(null);
	const [columnCount, setColumnCount] = useState(initialColumnCount);
	const [ratios, setRatios] = useState<Record<string, number>>({});
	const probedImageIds = useRef(new Set<string>());

	useLayoutEffect(() => {
		const container = containerRef.current;
		if (!container) {
			return;
		}
		const observer = new ResizeObserver(([entry]) => {
			setColumnCount(columnCountFor(entry.contentRect.width));
		});
		observer.observe(container);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		const unprobed = images.filter(
			(image) => !probedImageIds.current.has(image._id),
		);
		for (const image of unprobed) {
			probedImageIds.current.add(image._id);
			const probe = new Image();
			probe.onload = () => {
				if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
					setRatios((previous) => ({
						...previous,
						[image._id]: probe.naturalHeight / probe.naturalWidth,
					}));
				}
			};
			probe.src = image.generatedImageUrl;
		}
	}, [images]);

	const columns = useMemo(() => {
		const distribution: GalleryImage["_id"][][] = Array.from(
			{ length: columnCount },
			() => [],
		);
		const heights = Array.from({ length: columnCount }, () => 0);
		for (const image of images) {
			const shortest = heights.indexOf(Math.min(...heights));
			distribution[shortest].push(image._id);
			heights[shortest] += ratios[image._id] ?? 1;
		}
		return distribution;
	}, [images, ratios, columnCount]);

	const imagesById = useMemo(
		() => new Map(images.map((image) => [image._id, image])),
		[images],
	);

	return (
		<div ref={containerRef} className="flex gap-3 lg:gap-4">
			{columns.map((column, index) => (
				<div
					className="flex min-w-0 flex-1 flex-col gap-3 lg:gap-4"
					key={index}
				>
					{column.map((imageId) => {
						const image = imagesById.get(imageId);
						if (!image) {
							return null;
						}
						return (
							<GeneratedImageViewer
								alt="Generated"
								imageUrl={image.generatedImageUrl}
								key={imageId}
								storageId={image.storageId}
							/>
						);
					})}
				</div>
			))}
		</div>
	);
}
