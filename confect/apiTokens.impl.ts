import * as Layer from "effect/Layer";
import { FunctionImpl, GroupImpl } from "./_generated/server";
import {
	deleteEncrypted,
	getKey,
	listEncryptedKeys,
	storeKey,
} from "./apiTokens";
import apiTokensSpec from "./apiTokens.spec";

export default GroupImpl.make(apiTokensSpec).pipe(
	Layer.provide(FunctionImpl.make(apiTokensSpec, "storeKey", storeKey)),
	Layer.provide(FunctionImpl.make(apiTokensSpec, "getKey", getKey)),
	Layer.provide(
		FunctionImpl.make(apiTokensSpec, "deleteEncrypted", deleteEncrypted),
	),
	Layer.provide(
		FunctionImpl.make(apiTokensSpec, "listEncryptedKeys", listEncryptedKeys),
	),
	GroupImpl.finalize,
);
