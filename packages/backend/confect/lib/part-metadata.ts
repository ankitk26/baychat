import * as Schema from "effect/Schema";

/** The `providerMetadata.convex` bag the upload flow writes. */
export const convexStorageSchema = Schema.Struct({
	storageId: Schema.optional(Schema.String),
});
export type ConvexStorageMetadata =
	| typeof convexStorageSchema.Type
	| null
	| undefined;

const decodeConvexStorage = Schema.decodeUnknownOption(convexStorageSchema, {
	onExcessProperty: "ignore",
});

/** The `providerMetadata.baychat` bag stored alongside file parts. */
export const baychatTextSchema = Schema.Struct({
	textContent: Schema.optional(Schema.String),
});
export type BaychatTextMetadata =
	| typeof baychatTextSchema.Type
	| null
	| undefined;

const decodeBaychatText = Schema.decodeUnknownOption(baychatTextSchema, {
	onExcessProperty: "ignore",
});

/** Decode the Convex storage id from an AI SDK provider metadata bag. */
export const getConvexStorageId = (
	metadata: ConvexStorageMetadata,
): string | undefined =>
	decodeConvexStorage(metadata).pipe((_) =>
		_._tag === "Some" ? _.value.storageId : undefined,
	);

/** Decode the extracted text content baychat stores alongside a file part. */
export const getBaychatTextContent = (metadata: BaychatTextMetadata): string =>
	decodeBaychatText(metadata).pipe(
		(_) => (_._tag === "Some" ? _.value : undefined),
		(text) => text?.textContent ?? "",
	);
