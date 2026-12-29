import { describe, expect, it } from "vitest";
import { createLocalRelayHavenClient } from "../../../../packages/grpc-client/src/local-transport";
import { dispatch } from "./serverless";
import { db, schema } from "../db";
import { checkSharedAuthThrottle } from "../services/auth-throttle";
import { eq } from "drizzle-orm";

describe("in-process protobuf transport", () => {
	const client = createLocalRelayHavenClient(dispatch);
	it("registers, creates a post, reads it, and enforces admin privileges", async () => {
		const registered = (
			await client.auth.register({
				email: "local@example.com",
				username: "localuser",
				displayName: "Local User",
				password: "strong-test-password",
			})
		).response;
		expect(registered.success).toBe(true);
		const { sessionToken, userId } = registered;
		const session = (await client.auth.validateSession({ sessionToken })).response;
		expect(session.valid).toBe(true);
		const created = (
			await client.posts.createPost({ sessionToken, content: "Serverless transport integration" })
		).response;
		expect(created.success).toBe(true);
		const post = (await client.posts.getPost({ postId: created.postId, sessionToken })).response;
		expect(post.content).toBe("Serverless transport integration");
		expect(typeof post.createdAt?.seconds).toBe("bigint");
		await expect(client.admin.getDashboardStats({ sessionToken })).rejects.toThrow();
		await db.update(schema.users).set({ role: "admin" }).where(eq(schema.users.id, userId));
		await expect(client.admin.getDashboardStats({ sessionToken })).resolves.toBeDefined();
	});
	it("enforces a shared normalized account limit and resets by window", async () => {
		const now = 120000;
		for (let i = 0; i < 10; i++) await checkSharedAuthThrottle("Case@example.com", now);
		await expect(checkSharedAuthThrottle(" case@EXAMPLE.com ", now)).rejects.toThrow(
			"Too many attempts",
		);
		await expect(checkSharedAuthThrottle("case@example.com", now + 60000)).resolves.toBeUndefined();
	});
	it("rejects oversized messages before dispatch", async () => {
		await expect(
			client.auth.login({ email: "local@example.com", password: "x".repeat(70000) }),
		).rejects.toThrow("Request too large");
	});
});
