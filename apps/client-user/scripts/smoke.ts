import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRelayHavenClient } from "@relayhaven/grpc-client";
const api = createRelayHavenClient({ host: "127.0.0.1:50051" });
const id = randomUUID().slice(0, 8);
const password = "smoke-test-password";
const a = (
	await api.auth.register({
		email: `smoke-${id}@example.test`,
		username: `smoke_${id}`,
		displayName: "Smoke test",
		password,
	})
).response;
assert(a.success, a.error);
const sessionToken = a.sessionToken;
const p = (await api.posts.createPost({ sessionToken, content: "Production smoke test" })).response;
assert(p.success, p.error);
assert((await api.likes.togglePostLike({ sessionToken, postId: p.postId })).response.liked);
assert(
	(await api.bookmarks.toggleBookmark({ sessionToken, postId: p.postId })).response.bookmarked,
);
const post = (await api.posts.getPost({ sessionToken, postId: p.postId })).response;
assert.equal(post.likeCount, 1);
assert.equal(post.isLiked, true);
assert.equal(post.isBookmarked, true);
const author = (await api.users.getUser({ username: `smoke_${id}` })).response;
assert.equal(author.email, "");
const report = (
	await api.admin.createReport({
		sessionToken,
		targetType: "post",
		targetId: p.postId,
		reason: "Smoke test report",
	})
).response;
assert(report.success, report.error);
await assert.rejects(async () => await api.admin.getDashboardStats({ sessionToken }));
const admin = (await api.auth.login({ email: "admin@relayhaven.test", password: "admin123" }))
	.response;
assert(admin.success, admin.error);
const stats = (await api.admin.getDashboardStats({ sessionToken: admin.sessionToken })).response;
assert(stats.pendingReports > 0);
const reports = (
	await api.admin.listReports({
		sessionToken: admin.sessionToken,
		pagination: { limit: 100, offset: 0 },
	})
).response.reports;
const created = reports.find((r) => r.targetId === p.postId);
assert(created);
assert(
	(
		await api.admin.reviewReport({
			sessionToken: admin.sessionToken,
			reportId: created.id,
			action: "remove_content",
		})
	).response.success,
);
await assert.rejects(async () => await api.posts.getPost({ sessionToken, postId: p.postId }));
assert(
	(
		await api.admin.banUser({
			sessionToken: admin.sessionToken,
			userId: a.userId,
			reason: "Smoke test",
		})
	).response.success,
);
assert.equal((await api.auth.validateSession({ sessionToken })).response.valid, false);
for (const [port, path] of [
	[3000, "/"],
	[3002, "/login"],
] as const) {
	const response = await fetch(`http://127.0.0.1:${port}${path}`);
	assert(response.ok, `HTTP ${port}: ${response.status}`);
	assert.match(await response.text(), /RelayHaven/i);
}
console.log("Smoke passed: auth, post, like, bookmark, privacy, reports, removal, ban, SSR.");
