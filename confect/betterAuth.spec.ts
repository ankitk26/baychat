import { FunctionSpec, GroupSpec } from "@confect/core";
import type {
	getCurrentUser,
	onCreate,
	onDelete,
	onUpdate,
} from "./betterAuth";

export default GroupSpec.make()
	.addFunction(
		FunctionSpec.convexPublicQuery<typeof getCurrentUser>()("getCurrentUser"),
	)
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof onCreate>()("onCreate"),
	)
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof onUpdate>()("onUpdate"),
	)
	.addFunction(
		FunctionSpec.convexInternalMutation<typeof onDelete>()("onDelete"),
	);
