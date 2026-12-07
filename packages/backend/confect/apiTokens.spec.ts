import { FunctionSpec, GroupSpec } from "@confect/core";
import type {
	deleteEncrypted,
	getKey,
	listEncryptedKeys,
	storeKey,
} from "./apiTokens";

export default GroupSpec.make()
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof storeKey>()("storeKey"),
	)
	.addFunction(FunctionSpec.convexInternalQuery<typeof getKey>()("getKey"))
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof deleteEncrypted>()(
			"deleteEncrypted",
		),
	)
	.addFunction(
		FunctionSpec.convexInternalQuery<typeof listEncryptedKeys>()(
			"listEncryptedKeys",
		),
	);
