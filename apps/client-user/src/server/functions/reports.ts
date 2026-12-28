import { createServerFn } from "@tanstack/react-start";
import { getGrpcClient, requireGrpcSessionToken } from "../../lib/grpc.server";

export const reportContent = createServerFn({ method: "POST" })
	.inputValidator(
		(data: { targetType: "post" | "comment" | "user"; targetId: string; reason: string }) => data,
	)
	.handler(async ({ data }) => {
		const sessionToken = await requireGrpcSessionToken();
		const { response } = await getGrpcClient().admin.createReport({ ...data, sessionToken });
		if (!response.success) throw new Error(response.error || "Reporting failed");
		return { success: true };
	});
