import { Ref } from "@confect/core";
import refs from "../../confect/_generated/refs";

// The old Convex `api`/`internal` objects, reimplemented over Confect's
// generated function refs. Group names match the previous Convex module
// paths, so call sites keep their shape; args and results now round-trip
// through the Effect schemas declared in the Confect specs.
export const api = refs.public;
export const internal = refs.internal;

// The TanStack Start auth helpers accept Convex FunctionReferences; derive
// one from a Confect ref where server code calls through them.
export const toConvexRef = <R extends Ref.Any>(ref: R) =>
	Ref.getFunctionReference(ref);
