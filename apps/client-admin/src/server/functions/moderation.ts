import { createServerFn } from "@tanstack/react-start";
import {
	getGrpcClient,
	requireAdminGrpcSessionToken,
	fromProtoTimestamp,
} from "../../lib/grpc.server";

async function adminClient() {
	const sessionToken = await requireAdminGrpcSessionToken();
	const client = getGrpcClient();
	const { response } = await client.auth.validateSession({ sessionToken });
	if (!response.valid || !["admin", "moderator"].includes(response.role))
		throw new Error("Admin access required");
	return { client, sessionToken };
}
const date = (value: Parameters<typeof fromProtoTimestamp>[0]) =>
	fromProtoTimestamp(value).toISOString();
const pagination = { limit: 100, offset: 0 };
export const dashboard = createServerFn().handler(async () => {
	const { client, sessionToken } = await adminClient();
	return (await client.admin.getDashboardStats({ sessionToken })).response;
});
export const users = createServerFn().handler(async () => {
	const { client, sessionToken } = await adminClient();
	const { response } = await client.admin.listUsers({ sessionToken, pagination });
	return response.users.map((u) => ({
		...u,
		createdAt: date(u.createdAt),
		updatedAt: date(u.updatedAt),
		bannedAt: u.bannedAt ? date(u.bannedAt) : null,
	}));
});
export const userDetail = createServerFn()
	.inputValidator((id: string) => id)
	.handler(async ({ data }) => {
		const { client, sessionToken } = await adminClient();
		const { response } = await client.admin.getUserDetails({ sessionToken, userId: data });
		if (!response.user) throw new Error("User not found");
		const u = response.user;
		return {
			...u,
			createdAt: date(u.createdAt),
			updatedAt: date(u.updatedAt),
			bannedAt: u.bannedAt ? date(u.bannedAt) : null,
		};
	});
export const posts = createServerFn().handler(async () => {
	const { client, sessionToken } = await adminClient();
	const { response } = await client.posts.getPosts({ sessionToken, pagination });
	return response.posts.map((p) => ({
		...p,
		createdAt: date(p.createdAt),
		updatedAt: date(p.updatedAt),
	}));
});
export const postDetail = createServerFn()
	.inputValidator((id: string) => id)
	.handler(async ({ data }) => {
		const { client, sessionToken } = await adminClient();
		const { response: p } = await client.posts.getPost({ sessionToken, postId: data });
		return { ...p, createdAt: date(p.createdAt), updatedAt: date(p.updatedAt) };
	});
export const comments = createServerFn().handler(async () => {
	const { client, sessionToken } = await adminClient();
	const { response } = await client.admin.listComments({ sessionToken, pagination });
	return response.comments.map((c) => ({ ...c, createdAt: date(c.createdAt) }));
});
export const reports = createServerFn().handler(async () => {
	const { client, sessionToken } = await adminClient();
	const { response } = await client.admin.listReports({ sessionToken, pagination });
	return response.reports.map((r) => ({
		...r,
		createdAt: date(r.createdAt),
		reviewedAt: r.reviewedAt ? date(r.reviewedAt) : null,
	}));
});
export const audit = createServerFn().handler(async () => {
	const { client, sessionToken } = await adminClient();
	const { response } = await client.admin.getAuditLogs({ sessionToken, pagination });
	return response.logs.map((l) => ({ ...l, createdAt: date(l.createdAt) }));
});
export const moderate = createServerFn({ method: "POST" })
	.inputValidator((data: { action: string; id: string; reason?: string; role?: string }) => data)
	.handler(async ({ data }) => {
		const { client, sessionToken } = await adminClient();
		const reason = data.reason || "Moderator action";
		let result: { success: boolean; error?: string };
		switch (data.action) {
			case "ban":
				result = (await client.admin.banUser({ sessionToken, userId: data.id, reason })).response;
				break;
			case "unban":
				result = (await client.admin.unbanUser({ sessionToken, userId: data.id })).response;
				break;
			case "role":
				result = (
					await client.admin.updateUserRole({
						sessionToken,
						userId: data.id,
						role: data.role || "",
					})
				).response;
				break;
			case "delete-user":
				result = (await client.admin.deleteUser({ sessionToken, userId: data.id })).response;
				break;
			case "delete-post":
				result = (await client.admin.deletePostAdmin({ sessionToken, postId: data.id, reason }))
					.response;
				break;
			case "delete-comment":
				result = (
					await client.admin.deleteCommentAdmin({ sessionToken, commentId: data.id, reason })
				).response;
				break;
			case "dismiss":
			case "review":
			case "remove_content":
			case "ban_user":
				result = (
					await client.admin.reviewReport({ sessionToken, reportId: data.id, action: data.action })
				).response;
				break;
			default:
				throw new Error("Unknown action");
		}
		if (!result.success) throw new Error(result.error || "Moderation failed");
		return { success: true };
	});
