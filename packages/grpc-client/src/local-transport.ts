import {
	mergeRpcOptions,
	RpcError,
	UnaryCall,
	type MethodInfo,
	type RpcOptions,
	type RpcTransport,
} from "@protobuf-ts/runtime-rpc";
import { createClientWithTransport } from "./client";

export type Dispatch = <I extends object, O extends object>(
	method: MethodInfo<I, O>,
	input: I,
) => Promise<O>;

// The same generated client contract is used in both deployment modes.
// No socket, public forwarding endpoint, or serialization of secrets is needed.
export function createLocalRelayHavenClient(dispatch: Dispatch) {
	const unsupported = () => {
		throw new RpcError("Streaming is not supported", "UNIMPLEMENTED");
	};
	const transport: RpcTransport = {
		mergeOptions: (options) => mergeRpcOptions({}, options),
		unary<I extends object, O extends object>(
			method: MethodInfo<I, O>,
			input: I,
			options: RpcOptions,
		) {
			const response = Promise.resolve().then(async () => {
				if (options.abort?.aborted) throw new RpcError("Cancelled", "CANCELLED");
				const bytes = method.I.toBinary(input, options.binaryOptions);
				if (bytes.byteLength > 64 * 1024)
					throw new RpcError("Request too large", "RESOURCE_EXHAUSTED");
				const result = await dispatch(method, method.I.fromBinary(bytes, options.binaryOptions));
				return method.O.fromBinary(
					method.O.toBinary(result, options.binaryOptions),
					options.binaryOptions,
				);
			});
			return new UnaryCall(
				method,
				options.meta ?? {},
				input,
				Promise.resolve({}),
				response,
				Promise.resolve({ code: "OK", detail: "" }),
				Promise.resolve({}),
			);
		},
		serverStreaming: unsupported,
		clientStreaming: unsupported,
		duplex: unsupported,
	};
	return createClientWithTransport(transport);
}
